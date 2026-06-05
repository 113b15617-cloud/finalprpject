<template>
  <div class="container my-5" style="max-width: 900px;">
    <h1 class="text-center mb-4">👨‍🏫 教師個人成績管理系統</h1>

    <div v-if="!currentUser" class="card p-4 shadow-sm mb-4">
      <h3 class="mb-3">教師登入 / 註冊</h3>
      <div class="mb-3">
        <label class="form-label">電子信箱</label>
        <input type="email" v-model="email" class="form-control" placeholder="teacher@email.com">
      </div>
      <div class="mb-3">
        <label class="form-label">密碼</label>
        <input type="password" v-model="password" class="form-control" placeholder="請輸入密碼">
      </div>
      <button @click="login" class="btn btn-primary me-2">登入</button>
      <button @click="register" class="btn btn-outline-secondary">註冊新教師帳號</button>
    </div>

    <div v-else class="card p-4 shadow-sm">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h5>目前教師：<span class="text-primary">{{ currentUser.email }}</span></h5>
        </div>
        <button @click="logout" class="btn btn-danger btn-sm">安全登出</button>
      </div>

      <div class="row g-3 mb-4 text-center" v-if="stats">
        <div class="col-md-3">
          <div class="bg-light p-3 rounded shadow-sm">
            <h6>總學生數</h6>
            <h3 class="text-dark">{{ stats.totalCount }} 人</h3>
          </div>
        </div>
        <div class="col-md-3">
          <div class="bg-success-subtle p-3 rounded shadow-sm">
            <h6 class="text-success">班級平均分</h6>
            <h3 class="text-success">{{ stats.average }} 分</h3>
          </div>
        </div>
        <div class="col-md-3">
          <div class="bg-warning-subtle p-3 rounded shadow-sm">
            <h6 class="text-warning">全班最高分</h6>
            <h3 class="text-warning">{{ stats.max }} 分</h3>
          </div>
        </div>
        <div class="col-md-3">
          <div class="bg-danger-subtle p-3 rounded shadow-sm">
            <h6 class="text-danger">全班最低分</h6>
            <h3 class="text-danger">{{ stats.min }} 分</h3>
          </div>
        </div>
      </div>

      <h4 class="mb-3">輸入學生成績</h4>
      <div class="row g-2 mb-4">
        <div class="col-md-3">
          <input type="text" v-model="form.studentId" class="form-control" placeholder="學號 (如: A110...)">
        </div>
        <div class="col-md-3">
          <input type="text" v-model="form.name" class="form-control" placeholder="學生姓名">
        </div>
        <div class="col-md-3">
          <input type="text" v-model="form.course" class="form-control" placeholder="科目 (如: 網頁設計)">
        </div>
        <div class="col-md-2">
          <input type="number" v-model="form.score" class="form-control" placeholder="分數" min="0" max="100">
        </div>
        <div class="col-md-1">
          <button @click="addStudent" class="btn btn-success w-100">新增</button>
        </div>
      </div>

      <h4 class="mb-3">班級成績總表</h4>
      <div class="table-responsive">
        <table class="table table-striped align-middle">
          <thead class="table-dark">
            <tr>
              <th>學號</th>
              <th>姓名</th>
              <th>科目</th>
              <th>分數</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="student in students" :key="student.id">
              <td>{{ student.studentId }}</td>
              <td>{{ student.name }}</td>
              <td>{{ student.course }}</td>
              <td>
                <span :class="student.score < 60 ? 'text-danger fw-bold' : ''">{{ student.score }}</span>
              </td>
              <td>
                <button @click="editStudent(student)" class="btn btn-warning btn-sm me-2">修改</button>
                <button @click="deleteStudent(student.id)" class="btn btn-danger btn-sm">刪除</button>
              </td>
            </tr>
            <tr v-if="students.length === 0">
              <td colspan="5" class="text-center text-muted">目前暫無學生資料，請由上方新增。</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { initializeApp } from 'firebase/app'
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth'
import axios from 'axios'

// ⚠️ 請把這裡替換成你自己的 Firebase Config 金鑰！
const firebaseConfig = {
  apiKey: "AIzaSyC5pYEYf0Rx8lHNMpZuuZPRzIOQDploLkY",
  authDomain: "my-final-project-a01fa.firebaseapp.com",
  projectId: "my-final-project-a01fa",
  storageBucket: "my-final-project-a01fa.firebasestorage.app",
  messagingSenderId: "1012570978471",
  appId: "1:1012570978471:web:231ed0f61ee3456e908382"
};

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)

const email = ref('')
const password = ref('')
const currentUser = ref(null)

const students = ref([])
const stats = ref(null)
const API_URL = 'https://grade-backend-u6pf.onrender.com/api/grades'

const form = ref({
  studentId: '',
  name: '',
  course: '',
  score: ''
})

// 監聽登入狀態
onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUser.value = user
    fetchGrades()
  } else {
    currentUser.value = null
    students.value = []
    stats.value = null
  }
})

// 取得所有成績 (Read)
const fetchGrades = async () => {
  if (!currentUser.value) return
  try {
    // 💡 規格書核心：把 Firebase Token 塞進 Header 傳給後端驗證
    const token = await currentUser.value.getIdToken()
    const response = await axios.get(API_URL, {
      headers: { Authorization: `Bearer ${token}` }
    })
    students.value = response.data.students
    stats.value = response.data.stats
  } catch (error) {
    alert('讀取成績失敗: ' + error.message)
  }
}

// 新增成績 (Create)
const addStudent = async () => {
  if (!form.value.studentId || !form.value.name || !form.value.course || form.value.score === '') {
    return alert('請填寫完整學生資料')
  }
  try {
    const token = await currentUser.value.getIdToken()
    await axios.post(API_URL, form.value, {
      headers: { Authorization: `Bearer ${token}` }
    })
    alert('學生資料新增成功')
    form.value = { studentId: '', name: '', course: '', score: '' } // 清空表單
    fetchGrades()
  } catch (error) {
    alert('新增失敗: ' + error.message)
  }
}

// 修改成績 (Update)
const editStudent = async (student) => {
  const newScore = prompt(`請輸入 ${student.name} 的新分數:`, student.score)
  if (newScore === null || newScore === '') return

  try {
    const token = await currentUser.value.getIdToken()
    await axios.put(`${API_URL}/${student.id}`, {
      studentId: student.studentId,
      name: student.name,
      course: student.course,
      score: Number(newScore)
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })
    alert('修改成功')
    fetchGrades()
  } catch (error) {
    alert('修改失敗: ' + error.message)
  }
}

// 刪除成績 (Delete)
const deleteStudent = async (id) => {
  if (!confirm('確定要刪除這筆學生資料嗎？')) return
  try {
    const token = await currentUser.value.getIdToken()
    await axios.delete(`${API_URL}/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    alert('刪除成功')
    fetchGrades()
  } catch (error) {
    alert('刪除失敗: ' + error.message)
  }
}

// 會員功能
const register = async () => {
  try {
    await createUserWithEmailAndPassword(auth, email.value, password.value)
    alert('教師帳號註冊成功並已自動登入！')
  } catch (error) {
    alert('註冊失敗: ' + error.message)
  }
}

const login = async () => {
  try {
    await signInWithEmailAndPassword(auth, email.value, password.value)
    alert('登入成功！')
  } catch (error) {
    alert('登入失敗: ' + error.message)
  }
}

const logout = async () => {
  await signOut(auth)
  alert('已登出')
}
</script>