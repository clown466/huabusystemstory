use reqwest::Client;
use serde::Deserialize;
use serde_json::{json, Value};
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::RwLock;
use tracing::info;
use base64::{engine::general_purpose::STANDARD, Engine};

use crate::ai::error::AIError;
use crate::ai::{AIProvider, GenerateRequest};

const DEFAULT_BASE_URL: &str = "https://ai.comfly.chat";
const IMAGES_GENERATIONS_PATH: &str = "/v1/images/generations";

#[derive(Debug, Deserialize)]
struct ImageResponseData {
    url: Option<String>,
    b64_json: Option<String>,
}

#[derive(Debug, Deserialize)]
struct ImagesResponse {
    data: Option<Vec<ImageResponseData>>,
}

pub struct ComflyProvider {
    client: Client,
    api_key: Arc<RwLock<Option<String>>>,
    base_url: String,
}

fn decode_file_url_path(value: &str) -> String {
    let raw = value.trim_start_matches("file://");
    let decoded = urlencoding::decode(raw)
        .map(|result| result.into_owned())
        .unwrap_or_else(|_| raw.to_string());
    let normalized = if decoded.starts_with('/')
        && decoded.len() > 2
        && decoded.as_bytes().get(2) == Some(&b':')
    {
        &decoded[1..]
    } else {
        &decoded
    };
    normalized.to_string()
}

fn resolve_image_base64_payload(source: &str) -> Option<String> {
    let trimmed = source.trim();
    if trimmed.is_empty() {
        return None;
    }

    if trimmed.starts_with("http://") || trimmed.starts_with("https://") {
        return None;
    }

    if let Some((meta, payload)) = trimmed.split_once(',') {
        if meta.starts_with("data:") && meta.ends_with(";base64") && !payload.is_empty() {
            return Some(format!("data:image/png;base64,{}", payload));
        }
    }

    let likely_base64 = trimmed.len() > 256
        && trimmed
            .chars()
            .all(|ch| ch.is_ascii_alphanumeric() || ch == '+' || ch == '/' || ch == '=');
    if likely_base64 {
        return Some(format!("data:image/png;base64,{}", trimmed));
    }

    let path = if trimmed.starts_with("file://") {
        PathBuf::from(decode_file_url_path(trimmed))
    } else {
        PathBuf::from(trimmed)
    };
    let bytes = std::fs::read(path).ok()?;
    Some(format!("data:image/png;base64,{}", STANDARD.encode(bytes)))
}

fn resolve_image_url_or_base64(source: &str) -> Option<String> {
    let trimmed = source.trim();
    if trimmed.is_empty() {
        return None;
    }

    if trimmed.starts_with("http://") || trimmed.starts_with("https://") {
        return Some(trimmed.to_string());
    }

    resolve_image_base64_payload(trimmed)
}

impl ComflyProvider {
    pub fn new() -> Self {
        Self {
            client: Client::new(),
            api_key: Arc::new(RwLock::new(None)),
            base_url: DEFAULT_BASE_URL.to_string(),
        }
    }

    fn sanitize_model(model: &str) -> String {
        model
            .split_once('/')
            .map(|(_, bare)| bare.to_string())
            .unwrap_or_else(|| model.to_string())
    }

    /// Map frontend model names to Comfly API model names.
    /// nano-banana-2 → gemini-3.1-flash-image-preview (cheaper, same model)
    /// 2K resolution  → gemini-3.1-flash-image-preview-2k
    fn resolve_api_model(model: &str, size: &str) -> String {
        match model {
            "nano-banana-2" => {
                if size == "2K" {
                    "gemini-3.1-flash-image-preview-2k".to_string()
                } else {
                    "gemini-3.1-flash-image-preview".to_string()
                }
            }
            other => other.to_string(),
        }
    }
}

impl Default for ComflyProvider {
    fn default() -> Self {
        Self::new()
    }
}

#[async_trait::async_trait]
impl AIProvider for ComflyProvider {
    fn name(&self) -> &str {
        "comfly"
    }

    fn supports_model(&self, model: &str) -> bool {
        if model.starts_with("comfly/") {
            return true;
        }
        matches!(
            Self::sanitize_model(model).as_str(),
            "nano-banana-2" | "nano-banana-pro"
        )
    }

    fn list_models(&self) -> Vec<String> {
        vec![
            "comfly/nano-banana-2".to_string(),
            "comfly/nano-banana-pro".to_string(),
        ]
    }

    async fn set_api_key(&self, api_key: String) -> Result<(), AIError> {
        let mut key = self.api_key.write().await;
        *key = Some(api_key);
        Ok(())
    }

    async fn generate(&self, request: GenerateRequest) -> Result<String, AIError> {
        let api_key = self
            .api_key
            .read()
            .await
            .clone()
            .ok_or_else(|| AIError::InvalidRequest("API key not set".to_string()))?;

        let raw_model = Self::sanitize_model(&request.model);
        let model = Self::resolve_api_model(&raw_model, &request.size);

        let has_reference_images = request
            .reference_images
            .as_ref()
            .map(|images| !images.is_empty())
            .unwrap_or(false);

        info!(
            "[Comfly Request] model: {} → {}, size: {}, aspect_ratio: {}, refs: {}",
            raw_model,
            model,
            request.size,
            request.aspect_ratio,
            if has_reference_images { "yes" } else { "no" }
        );

        let endpoint = format!("{}{}", self.base_url, IMAGES_GENERATIONS_PATH);

        let mut body = json!({
            "model": model,
            "prompt": request.prompt,
            "aspect_ratio": request.aspect_ratio,
            "size": request.size,
            "response_format": "url"
        });

        if let Some(reference_images) = request.reference_images.as_ref().filter(|imgs| !imgs.is_empty()) {
            let image_urls: Vec<String> = reference_images
                .iter()
                .filter_map(|img| resolve_image_url_or_base64(img))
                .collect();
            if !image_urls.is_empty() {
                body["image_urls"] = json!(image_urls);
            }
        }

        info!("[Comfly API] URL: {}", endpoint);

        let response = self
            .client
            .post(&endpoint)
            .header("Authorization", format!("Bearer {}", api_key))
            .header("Content-Type", "application/json")
            .json(&body)
            .send()
            .await?;

        if !response.status().is_success() {
            let status = response.status();
            let error_text = response.text().await.unwrap_or_default();
            return Err(AIError::Provider(format!(
                "Comfly API error {}: {}",
                status, error_text
            )));
        }

        let raw_body = response.text().await.unwrap_or_default();

        if let Ok(images_response) = serde_json::from_str::<ImagesResponse>(&raw_body) {
            if let Some(data) = images_response.data {
                if let Some(first) = data.first() {
                    if let Some(url) = &first.url {
                        if !url.trim().is_empty() {
                            return Ok(url.clone());
                        }
                    }
                    if let Some(b64) = &first.b64_json {
                        if !b64.trim().is_empty() {
                            return Ok(format!("data:image/png;base64,{}", b64));
                        }
                    }
                }
            }
        }

        let parsed: Value = serde_json::from_str(&raw_body).map_err(|err| {
            AIError::Provider(format!(
                "Comfly invalid JSON response: {}; raw={}",
                err, raw_body
            ))
        })?;

        let url_candidates = [
            "/data/0/url",
            "/data/0/revised_prompt",
            "/output/0",
            "/images/0/url",
            "/result/0/url",
            "/url",
        ];
        for pointer in url_candidates {
            if let Some(url) = parsed.pointer(pointer).and_then(|v| v.as_str()) {
                if !url.trim().is_empty() {
                    return Ok(url.to_string());
                }
            }
        }

        Err(AIError::Provider(format!(
            "Comfly response did not contain image URL: {}",
            raw_body
        )))
    }
}
