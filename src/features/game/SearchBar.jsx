// src/features/game/SearchBar.jsx
import { useState, useEffect } from 'react';
import { useDebounce } from '@hooks/useDebounce';
import { searchSongs } from '@services/musicApi';
import { Search, Loader2 } from 'lucide-react';

export const SearchBar = ({ onGuess }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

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
    onGuess(song); 
    setSearchTerm('');
    setResults([]);
  };

  return (
    <div className="relative w-full max-w-md mx-auto">
      
      {/* RESULTADOS (Ahora se abren hacia ARRIBA) */}
      {results.length > 0 && (
        <ul className="absolute bottom-full left-0 right-0 mb-3 bg-gray-900 border border-gray-700 rounded-xl shadow-[0_-10px_40px_rgba(0,0,0,0.5)] max-h-60 overflow-y-auto z-50 divide-y divide-gray-800 custom-scrollbar">
          {results.map((song) => (
            <li 
              key={song.id}
              onClick={() => handleSelectSong(song)}
              className="flex items-center gap-3 p-3 hover:bg-gray-800 cursor-pointer transition-colors"
            >
              <img 
                src={song.albumCover} 
                alt="cover" 
                className="w-12 h-12 rounded-md shadow-md object-cover" 
              />
              <div className="text-left flex-1 min-w-0">
                <strong className="block text-gray-100 truncate text-sm sm:text-base font-bold">
                  {song.title}
                </strong>
                <div className="text-xs text-gray-400 truncate mt-0.5">
                  {song.artist}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* INPUT PRINCIPAL */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          placeholder="Buscá una canción o artista..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-12 pr-4 py-3 sm:py-4 bg-gray-900 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-all shadow-inner text-sm sm:text-base"
        />
        {isSearching && (
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
            <Loader2 className="h-5 w-5 text-green-400 animate-spin" />
          </div>
        )}
      </div>
    </div>
  );
};