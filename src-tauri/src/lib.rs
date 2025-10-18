mod check_fn;
use check_fn::check;
mod copy_fn;
use copy_fn::copy;
mod login_fn;
mod send_fn;
use log::info;
use login_fn::login;
use send_fn::send;
mod select_fn;
use select_fn::select;
use simplelog::{
    ColorChoice, CombinedLogger, Config, LevelFilter, SimpleLogger, TermLogger, TerminalMode,
    WriteLogger,
};
use sqlx::SqlitePool;
use std::path::Path;
use std::{fs, fs::File};
use tokio::sync::OnceCell;

static POOL: OnceCell<SqlitePool> = OnceCell::const_new();

async fn db_connect_fn() -> &'static SqlitePool {
    info!("DB connect start");
    let db_url = dotenv::var("DATABASE_URL").unwrap();
    POOL.get_or_init(|| async { SqlitePool::connect(&db_url).await.unwrap() })
        .await
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub async fn run() {
    let path = Path::new("./logs/");
    if let Ok(false) = fs::exists(path) {
        fs::create_dir_all(path).unwrap();
    }

    Path::new("./logs/my_rust_binary.log");
    CombinedLogger::init(vec![
        TermLogger::new(
            LevelFilter::Warn,
            Config::default(),
            TerminalMode::Mixed,
            ColorChoice::Auto,
        ),
        SimpleLogger::new(LevelFilter::Warn, Config::default()),
        WriteLogger::new(
            LevelFilter::Info,
            Config::default(),
            File::create("./logs/my_rust_binary.log").unwrap(),
        ),
    ])
    .unwrap();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            check::api_check,
            copy::copy_fn,
            send::send_fn,
            login::login_fn,
            select::select_fn
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
