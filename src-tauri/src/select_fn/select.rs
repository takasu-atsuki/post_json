use crate::db_connect_fn;
use crate::login::User;
use serde::Serialize;
use std::collections::BTreeMap;
use std::ops::Deref;

#[derive(Debug, Serialize, Clone)]
pub struct ResponseDetail {
    url: String,
    content: String,
    send_date: Option<String>,
}

#[tauri::command(rename_all = "snake_case")]
pub async fn select_fn(user: Option<User>) -> BTreeMap<String, Vec<ResponseDetail>> {
    let pool = db_connect_fn().await;
    let mut result: Option<Vec<ResponseDetail>> = None;
    let mut b_treemap_response: BTreeMap<String, Vec<ResponseDetail>> = BTreeMap::new();
    if let Some(user) = user {
        result = Some(
            sqlx::query_as!(
                ResponseDetail,
                "SELECT url, content, datetime(send_date, '+9 hours') AS send_date FROM posts WHERE user_id = ?",
                user.id,
            )
            .fetch_all(pool)
            .await
            .unwrap(),
        );
        if let Some(response_details) = result {
            for response_detail in response_details.iter() {
                b_treemap_response
                    .entry(response_detail.url.clone())
                    .or_insert(vec![response_detail.clone()])
                    .push(response_detail.clone());
            }
        }
    };
    b_treemap_response
}
