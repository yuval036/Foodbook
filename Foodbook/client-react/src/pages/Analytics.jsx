import React, { useEffect, useState } from "react";
import { getTopGroups, getPostsPerMonth } from "../api";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area } from "recharts";

export default function Analytics() {
  const [topGroups, setTopGroups] = useState([]);
  const [perMonth, setPerMonth] = useState([]);

  useEffect(() => {
    async function run() {
      const g = await getTopGroups(5);
      setTopGroups(g.items || []);
      const m = await getPostsPerMonth();
      const items = (m.items || []).map(it => ({
        label: `${String(it.month).padStart(2, "0")}/${String(it.year).slice(-2)}`,
        count: it.count
      }));
      setPerMonth(items);
    }
    run();
  }, []);

  return (
    <div>
      <h3 className="title">Analytics</h3>

      <div className="card">
        <h4 className="subtitle">Top Active Groups</h4>
        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={topGroups.map(g => ({ name: g.name, posts: g.posts }))}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="posts" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h4 className="subtitle">Posts per Month (last 12 months)</h4>
        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <AreaChart data={perMonth}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Area type="monotone" dataKey="count" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}