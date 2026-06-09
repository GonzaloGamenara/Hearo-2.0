// src/services/leaderboardApi.js
import { supabase } from './supabaseClient';

// Helper para obtener o crear el ID único del dispositivo
export const getOrCreateUserId = () => {
  let userId = localStorage.getItem('enUnaNota_userId');
  if (!userId) {
    // Generamos un ID único aleatorio y seguro
    userId = self.crypto.randomUUID();
    localStorage.setItem('enUnaNota_userId', userId);
  }
  return userId;
};

export const submitScore = async (username, points, gameStatus) => {
  const today = new Date().toISOString().split('T')[0];
  const userId = getOrCreateUserId();

  try {
    // 1. VALIDACIÓN DE IDENTIDAD: ¿El nombre ya lo usa otro dispositivo?
    const { data: nameCheck, error: checkError } = await supabase
      .from('leaderboard')
      .select('user_id')
      .eq('username', username)
      .neq('user_id', userId) // Que NO sea mi ID
      .limit(1);

    if (checkError) throw checkError;
    if (nameCheck && nameCheck.length > 0) {
      return { success: false, error: 'username_taken' };
    }

    // 2. CÁLCULO DE RACHAS (STREAKS)
    // Buscamos la última partida de este usuario para ver su racha previa
    const { data: lastGame } = await supabase
      .from('leaderboard')
      .select('date, streak')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(1);

    let currentStreak = 0;

    if (gameStatus === 'won') {
      if (lastGame && lastGame.length > 0) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        // Si jugó ayer y viene con racha, le sumamos 1. Si no, arranca en 1.
        if (lastGame[0].date === yesterdayStr) {
          currentStreak = lastGame[0].streak + 1;
        } else {
          currentStreak = 1;
        }
      } else {
        currentStreak = 1; // Primera partida ganada de su vida
      }
    } else {
      currentStreak = 0; // Si perdió o se rindió, la racha vuelve a cero
    }

    // 3. ENVIAR A LA BASE DE DATOS
    const { error: insertError } = await supabase
      .from('leaderboard')
      .insert([{ username, points, date: today, user_id: userId, streak: currentStreak }]);

    if (insertError) {
      // Si salta el error de restricción única es porque ya jugó hoy
      if (insertError.code === '23505') return { success: false, error: 'already_played' };
      throw insertError;
    }

    return { success: true, streak: currentStreak };
  } catch (error) {
    console.error("Error en Supabase:", error);
    return { success: false, error: 'server_error' };
  }
};

export const getDailyLeaderboard = async () => {
  const today = new Date().toISOString().split('T')[0];

  try {
    // Traemos también la columna streak para mostrar los fueguitos
    const { data, error } = await supabase
      .from('leaderboard')
      .select('username, points, status:streak') // traemos el streak
      .eq('date', today)
      .order('points', { ascending: false })
      .limit(10);

    if (error) throw error;
    
    // Mapeamos para mantener limpia la UI
    return data.map(p => ({
      username: p.username,
      points: p.points,
      streak: p.status // supbabase renombra o lo leemos directo
    })) || [];
  } catch (error) {
    console.error("Error al traer posiciones:", error);
    return [];
  }
};