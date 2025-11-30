import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCoiRp8RWyFVKuyUSZrTeBrpt4P2gR41LM",
  authDomain: "cv-review-479708.firebaseapp.com",
  projectId: "cv-review-479708",
  storageBucket: "cv-review-479708.firebasestorage.app",
  messagingSenderId: "870345759634",
  appId: "1:870345759634:web:c30fcf5dc7b3a790e33f4b",
  measurementId: "G-Q9LTQS0MP3"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
