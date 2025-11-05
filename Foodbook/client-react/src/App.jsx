import React, { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { isAuthed } from "./api";
import Auth from "./auth/Auth";
import Header from "./components/Header";
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import Groups from "./pages/Groups";
import GroupView from "./pages/GroupView";
import UserView from "./pages/UserView";
import Chat from "./pages/Chat";
import SearchResults from "./pages/SearchResults";
import Analytics from "./pages/Analytics";

export default function App() {
  const [authed, setAuthed] = useState(isAuthed());
  if (!authed) return <Auth onDone={() => setAuthed(true)} />;

  return (
    <BrowserRouter>
      <div className="container">
        <Header />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/groups" element={<Groups />} />
          <Route path="/groups/:id" element={<GroupView />} />
          <Route path="/users/:id" element={<UserView />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}