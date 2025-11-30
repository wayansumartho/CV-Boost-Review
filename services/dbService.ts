import { db } from '../firebase';
import { collection, addDoc, query, where, orderBy, getDocs, Timestamp } from 'firebase/firestore';
import { CVRecord, AnalysisResult } from '../types';

const COLLECTION_NAME = 'cv_analyses';

export const saveAnalysis = async (userId: string, fileName: string, result: AnalysisResult) => {
  try {
    await addDoc(collection(db, COLLECTION_NAME), {
      userId,
      fileName,
      result,
      timestamp: Timestamp.now()
    });
  } catch (error) {
    console.error("Error saving analysis:", error);
    // Don't block UI on save failure
  }
};

export const getUserHistory = async (userId: string): Promise<CVRecord[]> => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where("userId", "==", userId),
      orderBy("timestamp", "desc")
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp.toMillis()
    } as CVRecord));
  } catch (error) {
    console.error("Error fetching history:", error);
    return [];
  }
};
