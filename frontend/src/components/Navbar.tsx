import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { TrendingUp, LogOut } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-gray-900 border-b border-gray-800 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-white font-bold text-lg hover:text-blue-400 transition-colors"
        >
          <TrendingUp className="w-6 h-6 text-blue-500" />
          PortfolioAI
        </button>
        {user && (
          <div className="flex items-center gap-4">
            <span className="text-gray-400 text-sm">
              {user.username}
            </span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-gray-400 hover:text-red-400 transition-colors text-sm"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
