// src/utils/storage.js

const STORAGE_KEY = 'enUnaNota_gameState';

export const saveGameState = (state) => {
  // Guardamos el estado junto con la fecha de hoy
  const today = new Date().toISOString().split('T')[0];
  const dataToSave = { ...state, date: today };
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
};

export const loadGameState = () => {
  const savedData = localStorage.getItem(STORAGE_KEY);
  if (!savedData) return null;

  try {
    const parsedData = JSON.parse(savedData);
    const today = new Date().toISOString().split('T')[0];

    // Si la partida guardada es de ayer o antes, la borramos y arrancamos de cero
    if (parsedData.date !== today) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return parsedData;
  } catch (error) {
    console.error("Error leyendo el guardado:", error);
    return null;
  }
};