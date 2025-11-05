import React from "react";
import { Link } from "react-router-dom";
import HeaderSearch from "./HeaderSearch";

export default function Header() {
  return (
    <div className="header">
      <div className="brand">Foodbook</div>
      <div className="toolbar">
        <HeaderSearch />
        <Link className="btn" to="/">Home</Link>
        <Link className="btn" to="/profile">Profile</Link>
        <Link className="btn" to="/groups">Create Group</Link>
        <Link className="btn" to="/chat">Chat</Link>
        <Link className="btn" to="/analytics">Analytics</Link>
      </div>
    </div>
  );
}