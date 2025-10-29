import { Card } from '@/components/ui/card';
import { Trophy } from 'lucide-react';
import type { Shark } from '@shared/game-types';

interface LeaderboardProps {
  sharks: Shark[];
  playerId: string | null;
}

export function Leaderboard({ sharks, playerId }: LeaderboardProps) {
  const sortedSharks = [...sharks].sort((a, b) => b.sardineCount - a.sardineCount).slice(0, 10);

  if (sortedSharks.length === 0) return null;

  return (
    <div className="fixed top-4 left-4 z-10">
      <Card className="bg-black/70 text-white border-white/20 backdrop-blur-sm p-3 min-w-[200px]">
        <div className="flex items-center gap-2 mb-2">
          <Trophy className="h-4 w-4 text-yellow-400" />
          <h3 className="font-bold text-sm">Leaderboard</h3>
        </div>
        <div className="space-y-1">
          {sortedSharks.map((shark, index) => (
            <div
              key={shark.id}
              className={`flex items-center justify-between text-xs ${
                shark.id === playerId ? 'bg-blue-500/30 px-1 rounded' : ''
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-gray-400 w-4">{index + 1}.</span>
                <span className="truncate max-w-[100px]">{shark.nickname || 'Shark'}</span>
              </div>
              <span className="font-mono">{shark.sardineCount}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
