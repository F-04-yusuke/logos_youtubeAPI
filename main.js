import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import {
    getFirestore, collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, deleteDoc, doc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

// --- Firebase 設定 ---
const firebaseConfig = {
    apiKey: "",
    authDomain: "chat202512061300.firebaseapp.com",
    projectId: "chat202512061300",
    storageBucket: "chat202512061300.firebasestorage.app",
    messagingSenderId: "582481968056",
    appId: "1:582481968056:web:d0fcb4de9e06defb006d4d"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// --- YouTube API 設定 ---
const YOUTUBE_API_KEY = "";

// 1. 日時を読みやすい形式に変換する関数
function convertTimestampToDatetime(timestamp) {
    const _d = timestamp ? new Date(timestamp * 1000) : new Date();
    const Y = _d.getFullYear();
    const m = (_d.getMonth() + 1).toString().padStart(2, '0');
    const d = _d.getDate().toString().padStart(2, '0');
    const H = _d.getHours().toString().padStart(2, '0');
    const i = _d.getMinutes().toString().padStart(2, '0');
    const s = _d.getSeconds().toString().padStart(2, '0');
    return `${Y}/${m}/${d} ${H}:${i}:${s}`;
}

// 2. URLからYouTubeの動画IDを抽出する関数
function getYouTubeID(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    if (match && match[2].length === 11) {
        return match[2];
    } else {
        return null;
    }
}

// 3. 入力欄をきれいにする関数
function clearInput() {
    $("#url").val("");
    $("#time_page").val("");
    $("#summary").val("");
}

// 4. 投稿ボタンクリック時の処理
$("#send").on("click", function () {
    const url = $("#url").val();
    const type = $("#source_type").val();
    const timePage = $("#time_page").val();
    const summary = $("#summary").val();

    if (type === "youtube" && url) {
        const videoId = getYouTubeID(url);
        if (videoId) {
            const apiUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${YOUTUBE_API_KEY}`;
            
            // axiosでYouTube情報を取得してから保存
            axios.get(apiUrl)
                .then(function (response) {
                    let title = "";
                    let thumbnail = "";

                    if (response.data.items.length > 0) {
                        title = response.data.items[0].snippet.title;
                        thumbnail = response.data.items[0].snippet.thumbnails.default.url;
                    }

                    const postData = {
                        url: url,
                        source_type: type,
                        title: title,
                        thumbnail: thumbnail,
                        time_page: timePage,
                        summary: summary,
                        time: serverTimestamp()
                    };
                    addDoc(collection(db, "logos_sources"), postData);
                    clearInput();
                })
                .catch(function (error) {
                    console.error("YouTube APIエラー:", error);
                });
        }
    } else {
        // YouTube以外の場合の保存
        const postData = {
            url: url,
            source_type: type,
            title: "",
            thumbnail: "",
            time_page: timePage,
            summary: summary,
            time: serverTimestamp()
        };
        addDoc(collection(db, "logos_sources"), postData);
        clearInput();
    }
});

// 5. リアルタイム表示処理
const q = query(collection(db, "logos_sources"), orderBy("time", "desc"));
onSnapshot(q, (querySnapshot) => {
    const elements = [];
    querySnapshot.forEach((doc) => {
        const data = doc.data();

        // 時間データの安全な取得
        const seconds = data.time ? data.time.seconds : Math.floor(Date.now() / 1000);
        const date = convertTimestampToDatetime(seconds);
        
        // プレビューHTMLの作成
        let previewHtml = ""; 
        if (data.thumbnail) {
            previewHtml = `<img src="${data.thumbnail}" class="thumb-img">`;
            previewHtml += `<span class="video-title">${data.title}</span>`;
        } else {
            previewHtml = `<a href="${data.url}" target="_blank">${data.url}</a>`;
        }

        elements.push(`
            <tr id="${doc.id}">
                <td>${previewHtml}</td>
                <td>${data.source_type}</td>
                <td>${data.time_page}</td>
                <td>${data.summary}</td>
                <td>${date}</td>
                <td><button class="delete-btn" data-id="${doc.id}">削除</button></td>
            </tr>
        `);
    });
    $("#output tbody").html(elements);
});

// 6. 削除処理
$(document).on("click", ".delete-btn", function () {
    const id = $(this).data("id");
    if (confirm("削除しますか？")) {
        deleteDoc(doc(db, "logos_sources", id));
    }
});