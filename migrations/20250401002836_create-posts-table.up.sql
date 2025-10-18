-- Add up migration script here
CREATE TABLE posts(
  id TEXT NOT NULL PRIMARY KEY,
  url TEXT NOT NULL,
  content TEXT NOT NULL,
  send_date TEXT DEFAULT CURRENT_TIMESTAMP,
  user_id TEXT,
  foreign key (user_id) references users(id)
)