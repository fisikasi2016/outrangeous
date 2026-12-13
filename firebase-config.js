import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getDatabase } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
const app=initializeApp({apiKey:'AIzaSyA7QxXAGlVr1DIh5xXd4cmTbE7acG9IjIIY',authDomain:'outrangeous.firebaseapp.com',databaseURL:'https://outrangeous-default-rtdb.europe-west1.firebasedatabase.app',projectId:'outrangeous',storageBucket:'outrangeous.firebasestorage.app',messagingSenderId:'435641111721',appId:'1:435641111721:web:39d5a73481f8faed6905b8'});
export const db=getDatabase(app), auth=getAuth(app);
export const ADMIN='IO35sa2jfdMQd4B0Qgak3rSZhKM2';
