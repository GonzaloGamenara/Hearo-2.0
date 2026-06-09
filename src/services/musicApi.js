// src/services/musicApi.js

// Usamos la API pública de iTunes. Le pasamos un término de búsqueda (ej: "Soda Stereo")
export const searchSongs = async (query) => {
  if (!query) return [];

  try {
    // limit=10 trae los 10 mejores resultados. entity=song asegura que sean canciones.
    const response = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=10`
    );
    
    const data = await response.json();

    // Filtramos y mapeamos solo lo que nos sirve para el juego
    return data.results
      .filter(song => song.previewUrl) // FUNDAMENTAL: Que tenga audio de muestra
      .map(song => ({
        id: song.trackId,
        title: song.trackName,
        artist: song.artistName,
        albumCover: song.artworkUrl100, // La fotito del disco para cuando adivinen
        audioUrl: song.previewUrl       // El clip de 30 segundos
      }));

  } catch (error) {
    console.error("Error buscando canciones:", error);
    return [];
  }
};

// src/services/musicApi.js

// ... (dejá tu función searchSongs tal cual está arriba) ...

// Nueva función para traer el Top 50 de Argentina
export const getTopSongs = async () => {
  try {
    // Le pegamos al feed público de Apple Music (ar = Argentina)
    const response = await fetch('https://itunes.apple.com/ar/rss/topsongs/limit=50/json');
    const data = await response.json();

    // La estructura que devuelve Apple es medio rara, así que mapeamos 
    // solo lo que nos importa: título y artista.
    return data.feed.entry.map(entry => ({
      title: entry['im:name'].label,
      artist: entry['im:artist'].label
    }));
  } catch (error) {
    console.error("Error trayendo el Top 50:", error);
    return [];
  }
};