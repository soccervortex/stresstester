"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Users, 
  Plus, 
  UserPlus, 
  Shield, 
  Settings, 
  Loader2
} from "lucide-react";

interface TeamMember {
  userId: string;
  role: "admin" | "member";
  email?: string;
}

interface Team {
  _id: string;
  name: string;
  ownerId: string;
  members: TeamMember[];
  createdAt: string;
}

export default function TeamManagement() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [newTeamName, setNewTeamName] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const res = await fetch("/api/teams");
      const data = await res.json();
      setTeams(data);
    } catch (err) {
      console.error("Failed to fetch teams:", err);
    } finally {
      setFetching(false);
    }
  };

  const createTeam = async () => {
    if (!newTeamName) return;
    setLoading(true);
    try {
      await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newTeamName }),
      });
      setNewTeamName("");
      fetchTeams();
    } catch (err) {
      console.error("Failed to create team:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-zinc-800 bg-zinc-950 text-zinc-100">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#00ff99]" />
            Organization & Teams
          </CardTitle>
          <CardDescription className="text-zinc-400">
            Collaborate with your team and share test results.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="team-name">Team Name</Label>
              <Input
                id="team-name"
                placeholder="e.g. Engineering Team"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                className="border-zinc-800 bg-black focus:border-[#00ff99]"
              />
            </div>
            <Button 
              onClick={createTeam} 
              disabled={loading || !newTeamName}
              className="bg-[#00ff99] text-black hover:bg-[#00ff99]/90"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
              Create Team
            </Button>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-medium text-zinc-400">Your Teams</h4>
            {fetching ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-zinc-800" />
              </div>
            ) : teams.length === 0 ? (
              <div className="text-center py-8 rounded-xl border border-dashed border-zinc-800">
                <p className="text-sm text-zinc-500">No teams found. Create one to start collaborating.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {teams.map((team) => (
                  <div 
                    key={team._id} 
                    className="p-4 rounded-xl border border-zinc-800 bg-black/40 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h5 className="font-semibold text-zinc-100">{team.name}</h5>
                        <p className="text-xs text-zinc-500">
                          {team.members.length} {team.members.length === 1 ? "member" : "members"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" className="text-zinc-400 hover:text-white hover:bg-zinc-900">
                          <UserPlus className="h-4 w-4 mr-2" />
                          Invite
                        </Button>
                        <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white hover:bg-zinc-900">
                          <Settings className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      {team.members.map((member, idx) => (
                        <div key={idx} className="flex items-center justify-between text-sm py-1">
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-[#00ff99]/10 border border-[#00ff99]/20 flex items-center justify-center text-[10px] text-[#00ff99]">
                              {member.role === 'admin' ? <Shield className="h-3 w-3" /> : <Users className="h-3 w-3" />}
                            </div>
                            <span className="text-zinc-300">User ID: {member.userId.slice(-6)}</span>
                          </div>
                          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-zinc-900 text-zinc-500 border border-zinc-800">
                            {member.role}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
