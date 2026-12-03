//自分のファイルだけでは書けない複雑な処理を行うために、firebaseのプログラムから必要な関数だけ借りてくる命令
//import外部の道具を借りてくる　initializeAppfirebeseの仕組み全体を起動する関数
//from　何を借りてくるのか
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js";
import {
  getAuth,//認証機能を使えるようにする関数
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup
  //Googleログインのための関数群
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import {
  getFirestore,//Firestore機能を使えるようにする関数
  collection,//データを入れる箱の指定
  addDoc,//新しいデータを追加する関数
  getDocs,//条件に合うデータの取得
  deleteDoc,//指定したデータを削除する関数
  doc,//特定のドキュメントを取得する関数
  query,//条件を指定してデータを取得する関数
  where,//条件を指定する関数 どう並べるか
  orderBy,//並べ替えの条件を指定する関数
  serverTimestamp//保存した時間を自動で記録する関数
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";
// Firebaseの設定
const firebaseConfig = { // 自分のFirebaseプロジェクトを指定、authとdbを使える状態にする。
  apiKey: "AIzaSyCK6yZLH0hJf-20tqu7ERXc682O4s1lRxg",
  authDomain: "todo-9219f.firebaseapp.com",//認証
  projectId: "todo-9219f",//自分のプロジェクトに正しく接続するためのID
  storageBucket: "todo-9219f.firebasestorage.app",
  messagingSenderId: "281230698921",
  appId: "1:281230698921:web:581bf9d39915f4b1023cb8",
  measurementId: "G-070162DX6T"
};

// Firebase・Auth・Firestoreの初期化
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const todosCollection = collection(db, "todos");// todosという名前のコレクションを指定

// 認証用DOM要素
//document.getElementByIdはHTMLのid属性を指定して要素を取得する関数 
//INDEX.HTMLのid属性をjavascriptで要素を操作できるように掴む
const authSection = document.getElementById("auth-section");
const emailInput = document.getElementById("email-input");
const passwordInput = document.getElementById("password-input");
const loginButton = document.getElementById("login-button");
const signupButton = document.getElementById("signup-button");
const authMessage = document.getElementById("auth-message");

// Todo用DOM要素
const todoSection = document.getElementById("todo-section");
const userEmailSpan = document.getElementById("user-email");
const logoutButton = document.getElementById("logout-button");
const todoInput = document.getElementById("todo-input");
const addButton = document.getElementById("add-button");
const todoList = document.getElementById("todo-list");

// 付箋のカラーリスト
const noteColors = ["note-yellow", "note-pink", "note-blue", "note-green"];

// 現在ログイン中のユーザーを保持　今のログイン状態を覚えておく変数
//ログインしたらユーザーの情報が入り、ログアウトしたらnullになる
let currentUser = null;

// 新規登録
//async この関数の中では時間のかかる処理（await)を使います。
//await　時間のかかる処理が終わるまで待つ命令(firebaseの処理は時間がかかるので、待つ必要がある)
async function handleSignup() {
  authMessage.textContent = "";
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  try {//try{}まずはこの中の処理をやってみて、もしエラーが出たらcatch{}の中の処理をやる
    await createUserWithEmailAndPassword(auth, email, password);//createUserWithEmailAndPassword()　firebaseの関数で、ユーザー登録をする関数
    emailInput.value = "";
    passwordInput.value = "";
  } catch (error) {
    authMessage.textContent = `登録エラー: ${error.message}`;
  }
}

// ログイン
//trim()　文字列の前後の空白を削除する関数
async function handleLogin() {
  authMessage.textContent = "";
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  try {
    await signInWithEmailAndPassword(auth, email, password);//signInWithEmailAndPassword()　firebaseの関数で、ログインする関数(メールアドレスとパスワードで)
    emailInput.value = "";
    passwordInput.value = "";
  } catch (error) {
    authMessage.textContent = `ログインエラー: ${error.message}`;
  }
}
const googleLoginButton = document.getElementById("google-login-button");
const googleProvider = new GoogleAuthProvider();

// Googleログイン
async function handleGoogleLogin() {
  authMessage.textContent = "";
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (error) {
    authMessage.textContent = `Googleログインエラー: ${error.message}`;
  }
}

googleLoginButton.addEventListener("click", handleGoogleLogin);

// ログアウト
async function handleLogout() {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("ログアウトエラー:", error);
  }
}

// ログイン中ユーザーのTodo一覧を読み込む
async function loadTodos() {
  todoList.innerHTML = "";
  if (!currentUser) return;

  const q = query(
    todosCollection,
    where("userId", "==", currentUser.uid),
    orderBy("createdAt", "asc")
  );
  const querySnapshot = await getDocs(q);

  querySnapshot.forEach((docSnap) => {
    const todo = docSnap.data();
    const todoItem = document.createElement("div");

    const hash = docSnap.id.charCodeAt(0) + docSnap.id.charCodeAt(1);
    const colorClass = noteColors[hash % noteColors.length];
    todoItem.className = `todo-item ${colorClass}`;

    const textSpan = document.createElement("span");
    textSpan.className = "todo-text";
    textSpan.textContent = todo.text;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "はがす";
    deleteButton.onclick = () => deleteTodo(docSnap.id);

    todoItem.appendChild(textSpan);
    todoItem.appendChild(deleteButton);
    todoList.appendChild(todoItem);
  });
}

// タスクを追加する
async function addTodo() {
  if (!currentUser) return;
  const text = todoInput.value.trim();
  if (text === "") return;

  try {
    await addDoc(todosCollection, {
      text: text,
      userId: currentUser.uid,
      createdAt: serverTimestamp()
    });
    todoInput.value = "";
    await loadTodos();
  } catch (e) {
    console.error("追加エラー: ", e);
  }
}

// タスクを削除する
async function deleteTodo(id) {
  try {
    await deleteDoc(doc(db, "todos", id));
    await loadTodos();
  } catch (e) {
    console.error("削除エラー: ", e);
  }
}

// ログイン状態の監視
onAuthStateChanged(auth, async (user) => {
  currentUser = user;

  if (user) {
    // ログイン済みのとき
    authSection.style.display = "none";
    todoSection.style.display = "block";
    userEmailSpan.textContent = `${user.email} でログイン中`;
    await loadTodos();
  } else {
    // 未ログインのとき
    authSection.style.display = "block";
    todoSection.style.display = "none";
    userEmailSpan.textContent = "";
    todoList.innerHTML = "";
  }
});

// イベントリスナー登録
signupButton.addEventListener("click", handleSignup);
loginButton.addEventListener("click", handleLogin);
logoutButton.addEventListener("click", handleLogout);
addButton.addEventListener("click", addTodo);
todoInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    addTodo();
  }
});