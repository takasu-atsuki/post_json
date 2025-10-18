use crate::db_connect_fn;
use log::info;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Deserialize)]
pub struct UserData {
    name: String,
    register_flg: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct User {
    pub id: String,
    pub name: String,
}

impl User {
    fn new(id: String, name: String) -> Self {
        Self { id, name }
    }
}

#[tauri::command(rename_all = "snake_case")]
pub async fn login_fn(user_data: UserData) -> User {
    let pool = db_connect_fn().await;
    let uuid = Uuid::new_v4();
    let uuid_string = uuid.to_string();
    match user_data.register_flg {
        true => {
            let user = sqlx::query!("SELECT id, name FROM users WHERE name = ?", user_data.name)
                .fetch_one(pool)
                .await
                .unwrap();
            info!("WELCOM {:?}", user.name);
            User::new(user.id.unwrap(), user.name)
        }
        false => {
            sqlx::query!(
                "INSERT INTO users (id, name) VALUES (?, ?)",
                uuid_string,
                user_data.name
            )
            .execute(pool)
            .await
            .unwrap();
            info!("Register complete user");
            let user = sqlx::query!("SELECT id, name from users WHERE id = ?", uuid_string)
                .fetch_one(pool)
                .await
                .unwrap();
            User::new(user.id.unwrap(), user.name)
        }
    }
}
