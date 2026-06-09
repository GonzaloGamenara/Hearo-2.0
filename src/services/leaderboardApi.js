// src/services/leaderboardApi.js
import { supabase } from './supabaseClient';

// Función para enviar el puntaje real a la base de datos
export const submitScore = async (username, points) => {
  const today = new Date().toISOString().split('T')[0]; // Formato YYYY-MM-DD

  try {
    const { data, error } = await supabase
      .from('leaderboard') // Nombre de la tabla en Supabase
      .insert([
        { 
          username: username, 
          points: points, 
          date: today 
        }
      ]);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error al guardar el puntaje en Supabase:", error);
    return false;
  }
};

// Función para traer el Top 10 del día real de internet
export const getDailyLeaderboard = async () => {
  const today = new Date().toISOString().split('T')[0];

  try {
    const { data, error } = await supabase
      .from('leaderboard')
      .select('username, points')
      .eq('date', today)        // Filtrar solo los de hoy
      .order('points', { ascending: false }) // Ordenar de mayor a menor
      .limit(10);               // Traer solo el Top 10

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("Error al traer el leaderboard de Supabase:", error);
    return [];
  }
};