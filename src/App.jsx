// src/App.jsx
import { GameArea } from '@features/game/GameArea';

function App() {
  return (
    <main className="min-h-screen bg-gray-950 text-gray-100 font-sans antialiased selection:bg-green-500/30 selection:text-green-200">
      <GameArea />
    </main>
  );
}

export default App;