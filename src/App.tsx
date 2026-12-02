import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        {/* Routes and UI will be implemented in Phase 1 */}
        <></>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
