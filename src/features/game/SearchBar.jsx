// src/features/game/SearchBar.jsx
import { useState, useEffect } from 'react';
import { useDebounce } from '@hooks/useDebounce';
import { searchSongs } from '@services/musicApi';

export const SearchBar = ({ onGuess }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Usamos el hook: solo cambia si dejas de escribir por 500ms
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  useEffect(() => {
    const fetchResults = async () => {
      if (debouncedSearchTerm.length > 2) {
        setIsSearching(true);
        const data = await searchSongs(debouncedSearchTerm);
        setResults(data);
        setIsSearching(false);
      } else {
        setResults([]);
      }
    };

    fetchResults();
  }, [debouncedSearchTerm]);

  const handleSelectSong = (song) => {
    // Le mandamos la canción seleccionada al componente padre (GameArea)
    onGuess(song); 
    // Limpiamos el buscador
    setSearchTerm('');
    setResults([]);
  };

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: '400px', margin: '0 auto' }}>
      <input
        type="text"
        placeholder="Buscá una canción o artista..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{
          width: '100%',
          padding: '12px',
          fontSize: '1rem',
          boxSizing: 'border-box'
        }}
      />

      {isSearching && <p style={{ fontSize: '0.8rem', margin: '5px 0' }}>Buscando...</p>}

      {/* LISTA DESPLEGABLE DE RESULTADOS */}
      {results.length > 0 && (
        <ul style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          backgroundColor: 'white',
          border: '1px solid #ccc',
          listStyle: 'none',
          padding: 0,
          margin: 0,
          maxHeight: '250px',
          overflowY: 'auto',
          zIndex: 10
        }}>
          {results.map((song) => (
            <li 
              key={song.id}
              onClick={() => handleSelectSong(song)}
              style={{
                padding: '10px',
                borderBottom: '1px solid #eee',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                textAlign: 'left'
              }}
            >
              <img src={song.albumCover} alt="cover" style={{ width: '40px', height: '40px' }} />
              <div>
                <strong>{song.title}</strong>
                <div style={{ fontSize: '0.8rem', color: '#666' }}>{song.artist}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};