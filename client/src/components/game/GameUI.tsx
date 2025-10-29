import { Card } from '@/components/ui/card';
import { Fish, Zap } from 'lucide-react';
import type { Shark } from '@shared/game-types';

interface GameUIProps {
  playerShark: Shark | null;
  onBoost?: () => void;
  isBoosting?: boolean;
  fps?: number;
}

export function GameUI({ playerShark, onBoost, isBoosting = false, fps }: GameUIProps) {
  if (!playerShark) return null;

  const canBoost = playerShark.sardineCount > 0 && !isBoosting;

  return (
    <>
      {/* Top stats bar */}
      <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-10">
        <Card className="bg-black/70 text-white border-white/20 backdrop-blur-sm">
          <div className="flex items-center gap-6 px-6 py-3">
            {fps !== undefined && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>FPS: {fps}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Fish className="h-5 w-5" />
              <span className="font-bold text-lg">{playerShark.sardineCount}</span>
              <span className="text-sm text-gray-300">Sardines</span>
            </div>

            {(playerShark.hasMagnet || playerShark.hasSpeed || playerShark.hasShield || playerShark.hasSizeBoost) && (
              <>
                <div className="h-6 w-px bg-white/20" />
                <div className="flex items-center gap-2">
                  {playerShark.hasMagnet && (
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-yellow-400" />
                      <span className="text-xs text-yellow-400">Magnet</span>
                    </div>
                  )}
                  {playerShark.hasSpeed && (
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-blue-400" />
                      <span className="text-xs text-blue-400">Speed</span>
                    </div>
                  )}
                  {playerShark.hasShield && (
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-green-400" />
                      <span className="text-xs text-green-400">Shield</span>
                    </div>
                  )}
                  {playerShark.hasSizeBoost && (
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-purple-400" />
                      <span className="text-xs text-purple-400">Size Boost</span>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </Card>
      </div>

      {/* Mobile boost button */}
      <div className="fixed bottom-20 right-6 z-10 md:hidden">
        <button
          onClick={onBoost}
          disabled={!canBoost}
          className={`
            w-16 h-16 rounded-full flex items-center justify-center
            ${canBoost
              ? 'bg-blue-500 active:bg-blue-600 shadow-lg shadow-blue-500/50'
              : 'bg-gray-600 opacity-50'
            }
            ${isBoosting ? 'animate-pulse' : ''}
            transition-all duration-200 active:scale-95
          `}
          style={{ touchAction: 'manipulation' }}
        >
          <Zap className="h-8 w-8 text-white" fill={isBoosting ? "currentColor" : "none"} />
        </button>
      </div>

      {/* Instructions */}
      <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-10 max-w-[90vw]">
        <Card className="bg-black/70 text-white border-white/20 backdrop-blur-sm px-4 py-2">
          <p className="text-xs md:text-sm text-center">
            <span className="hidden md:inline">Move your mouse • </span>
            <span className="md:hidden">Swipe to move • Tap boost button • </span>
            Eat sardines to grow • Avoid larger sharks
          </p>
        </Card>
      </div>
    </>
  );
}