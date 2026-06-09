// src/services/musicApi.js

export const searchSongs = async (query) => {
  if (!query) return [];

  try {
    // Llamamos a nuestro proxy local
    const response = await fetch(
      `/api/search?term=${encodeURIComponent(query)}`,
    );
    const data = await response.json();

    if (!data.results) return [];

    return data.results
      .filter((song) => song.previewUrl)
      .map((song) => ({
        id: song.trackId,
        title: song.trackName,
        artist: song.artistName,
        albumCover: song.artworkUrl100,
        audioUrl: song.previewUrl,
      }));
  } catch (error) {
    console.error("Error buscando canciones:", error);
    return [];
  }
};

export const getTopSongs = async () => {
  try {
    // Llamamos a nuestro proxy para el top
    const response = await fetch("/api/top");
    const data = await response.json();

    if (!data.feed || !data.feed.entry) return [];

    return data.feed.entry.map((entry) => ({
      title: entry["im:name"].label,
      artist: entry["im:artist"].label,
    }));
  } catch (error) {
    console.error("Error trayendo el Top 50:", error);
    return [];
  }
};
