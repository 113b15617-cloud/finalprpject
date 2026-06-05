# 👨‍🏫 教師個人成績管理系統 (Grade Management System)

這是一個專門為教師設計的個人成績管理系統。本專案採用**前後端分離 (Decoupled Architecture)** 架構開發，前端使用 **Vue 3 (Vite)** 構建流暢的單頁應用介面，後端使用 **Node.js (Express)** 提供 RESTful API，並結合 **Firebase Authentication** 進行教師身份驗證，以及 **Firebase Firestore** 作為專屬資料庫儲存。

## 🌐 線上部署網址
* **前端網頁 (Vercel):** [請在此填寫你的 Vercel 前端網址]
* **後端 API 伺服器 (Render):** [請在此填寫你的 Render 後端網址]

---

## 🛠️ 使用技術
* **前端 (Frontend):** Vue 3 (Composition API / `<script setup>`), Vite, Axios, Bootstrap 5
* **後端 (Backend):** Node.js, Express.js, Firebase Admin SDK
* **資料庫 & 認證 (Database & Auth):** Firebase Firestore, Firebase Authentication (Email/Password)
* **部署平台 (Deployment):** Vercel (前端), Render (後端)

---

## 📐 系統架構與安全機制
本系統嚴格遵循「前端不直接存取資料庫」的安全原則，完整防護機制如下：
1. **教師登入：** 前端經由 Firebase Auth 登入成功後取得 `Firebase ID Token`。
2. **安全通訊：** 前端發送 HTTP 請求至 Express 後端時，必須在 `Authorization Header` 中附帶 `Bearer <Token>`。
3. **後端驗證：** Express 後端利用 `Firebase Admin SDK` 驗證 Token 的有效性，解析出該教師的 `uid`。
4. **資料隔離：** 所有 Firestore 的 CRUD 操作皆綁定該教師的 `uid`（`teacherId` 欄位），確保每位老師只能存取、修改自己班級的學生分數。

---

## 📁 專案資料夾結構
本專案結構嚴格對照規格書要求進行分層：
```text
grade-management-system/
├── backend/                  # 後端 Express 伺服器
│   ├── app.js                # 後端主程式、驗證 Middleware 與 CRUD 路由
│   ├── serviceAccountKey.json# Firebase Admin SDK 私密金鑰
│   └── package.json          # 後端相依套件紀錄
└── frontend/                 # 前端 Vue 專案
    ├── src/
    │   ├── App.vue           # 前端核心邏輯、Firebase 登入與成績管理介面
    │   └── main.js           # 進入點、引入 Bootstrap 樣式
    ├── index.html
    └── package.json          # 前端相依套件紀錄