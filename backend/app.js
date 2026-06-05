const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');

const app = express();
const PORT = process.env.PORT || 3000;

// 1. 允許跨來源資源共享 (讓前端 Vue 可以呼叫後端 API)
app.use(cors());
app.use(express.json());

// 2. 初始化 Firebase Admin SDK（優先讀取雲端環境變數，本地則讀取 JSON 檔案）
let serviceAccount;

if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
} else {
  serviceAccount = require('./serviceAccountKey.json');
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// 3. 【驗證 Middleware】教授要求的安全機制：檢查前端傳來的 Firebase ID Token
async function checkAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: '未提供驗證認證（Token）' });
    }

    const idToken = authHeader.split('Bearer ')[1];

    try {
        // 驗證 Token，解析出該教師的 uid
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        req.user = decodedToken; // 將教師資訊帶到後續的 API 路由中
        next();
    } catch (error) {
        return res.status(403).json({ error: 'Token 驗證失敗' });
    }
}

// =================================================================
// 4. 【後端 API 路由 - 具備完整 CRUD 功能】
// =================================================================

// 【Create】新增學生成績 (必須登入)
app.post('/api/grades', checkAuth, async (req, res) => {
    const { studentId, name, course, score } = req.body;
    const teacherId = req.user.uid; // 從 Token 解析出來的教師 UID

    if (!studentId || !name || !course || score === undefined) {
        return res.status(400).json({ error: '請填寫完整學生資料與成績' });
    }

    try {
        const docRef = await db.collection('grades').add({
            studentId,
            name,
            course,
            score: Number(score),
            teacherId, // 綁定目前這位老師
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        res.json({ message: '新增成功', id: docRef.id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 【Read】查詢該老師「專屬」的所有學生資料 (包含自動計算平均、最高、最低分)
app.get('/api/grades', checkAuth, async (req, res) => {
    const teacherId = req.user.uid;

    try {
        // 關鍵安全邏輯：只撈取該 teacherId 的資料
        const snapshot = await db.collection('grades').where('teacherId', '==', teacherId).get();
        
        let students = [];
        let totalScore = 0;
        let maxScore = -1;
        let minScore = 101;

        snapshot.forEach(doc => {
            const data = doc.data();
            students.push({ id: doc.id, ...data });
            
            const score = data.score;
            totalScore += score;
            if (score > maxScore) maxScore = score;
            if (score < minScore) minScore = score;
        });

        // 計算簡易統計資訊 (呼應教授規格書第四點功能：統計資訊)
        const count = students.length;
        const stats = {
            average: count > 0 ? (totalScore / count).toFixed(1) : 0,
            max: count > 0 ? maxScore : 0,
            min: count > 0 ? minScore : 0,
            totalCount: count
        };

        res.json({ students, stats });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 【Update】修改學生分數
app.put('/api/grades/:id', checkAuth, async (req, res) => {
    const { id } = req.params;
    const { score, name, course, studentId } = req.body;

    try {
        const docRef = db.collection('grades').doc(id);
        const docSnap = await docRef.get();

        if (!docSnap.exists) {
            return res.status(404).json({ error: '找不到該學生資料' });
        }

        // 安全防護：確保修改的人是資料擁有者
        if (docSnap.data().teacherId !== req.user.uid) {
            return res.status(403).json({ error: '權限不足，你不是該班級的任課老師' });
        }

        await docRef.update({
            studentId,
            name,
            course,
            score: Number(score)
        });

        res.json({ message: '修改成功' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 【Delete】刪除學生分數
app.delete('/api/grades/:id', checkAuth, async (req, res) => {
    const { id } = req.params;

    try {
        const docRef = db.collection('grades').doc(id);
        const docSnap = await docRef.get();

        if (!docSnap.exists) {
            return res.status(404).json({ error: '找不到該學生資料' });
        }

        // 安全防護
        if (docSnap.data().teacherId !== req.user.uid) {
            return res.status(403).json({ error: '權限不足' });
        }

        await docRef.delete();
        res.json({ message: '刪除成功' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 5. 啟動伺服器
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});