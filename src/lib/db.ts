import { database } from './firebase';
import { ref, push, get, child, update, remove } from 'firebase/database';

export interface AIApp {
  id?: string;
  name: string;
  description: string;
  category: string;
  url: string;
}

const dbRef = ref(database);
const aiAppsRef = ref(database, 'aiApps');

// Add a new AI app to the database
export const addAIApp = async (app: Omit<AIApp, 'id'>): Promise<string | null> => {
  try {
    const newAppRef = push(aiAppsRef, app);
    return newAppRef.key;
  } catch (error) {
    console.error("Error adding AI app: ", error);
    return null;
  }
};

// Get all AI apps from the database
export const getAllAIApps = async (): Promise<AIApp[]> => {
  try {
    const snapshot = await get(aiAppsRef);
    if (snapshot.exists()) {
      const appsData = snapshot.val();
      return Object.keys(appsData).map(key => ({
        id: key,
        ...appsData[key]
      }));
    } else {
      return [];
    }
  } catch (error) {
    console.error("Error getting AI apps: ", error);
    return [];
  }
};

// Get a single AI app by its ID
export const getAIAppById = async (id: string): Promise<AIApp | null> => {
  try {
    const snapshot = await get(child(aiAppsRef, id));
    if (snapshot.exists()) {
      return {
        id: id,
        ...snapshot.val()
      };
    } else {
      return null;
    }
  } catch (error) {
    console.error(`Error getting AI app with id ${id}: `, error);
    return null;
  }
};

// Update an existing AI app
export const updateAIApp = async (id: string, app: Partial<Omit<AIApp, 'id'>>): Promise<boolean> => {
  try {
    await update(child(aiAppsRef, id), app);
    return true;
  } catch (error) {
    console.error(`Error updating AI app with id ${id}: `, error);
    return false;
  }
};

// Delete an AI app
export const deleteAIApp = async (id: string): Promise<boolean> => {
  try {
    await remove(child(aiAppsRef, id));
    return true;
  } catch (error) {
    console.error(`Error deleting AI app with id ${id}: `, error);
    return false;
  }
};