import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import RequireAuth from './components/RequireAuth';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Community from './pages/Community';
import CreateCommunity from './pages/CreateCommunity';
import CreatePost from './pages/CreatePost';
import PostDetail from './pages/PostDetail';
import Profile from './pages/Profile';
import UserProfile from './pages/UserProfile';
import Chat from './pages/Chat';
import NotFound from './pages/NotFound';

const guarded = (page) => <RequireAuth>{page}</RequireAuth>;

export default function App() {
  return (
    <>
      <Navbar />
      <div className="main-layout">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/post/:id" element={<PostDetail />} />
            <Route path="/user/:username" element={<UserProfile />} />
            <Route path="/community/:id" element={<Community />} />
            <Route path="/create-community" element={guarded(<CreateCommunity />)} />
            <Route path="/create-post" element={guarded(<CreatePost />)} />
            <Route path="/profile" element={guarded(<Profile />)} />
            <Route path="/chat/:username" element={guarded(<Chat />)} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </>
  );
}
