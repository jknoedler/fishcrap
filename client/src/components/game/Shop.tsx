import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import type { SkinType } from '@shared/game-types';

interface ShopProps {
  onClose: () => void;
  onSelectSkin: (skin: SkinType) => void;
  currentSkin: SkinType;
}

interface SkinOption {
  id: SkinType;
  name: string;
  color: string;
  premium: boolean;
  price?: number;
  icon: string;
}

const SKINS: SkinOption[] = [
  { id: 'shark-blue', name: 'Blue Shark', color: '#3b82f6', premium: false, icon: '🦈' },
  { id: 'shark-red', name: 'Red Shark', color: '#ef4444', premium: false, icon: '🦈' },
  { id: 'shark-green', name: 'Green Shark', color: '#10b981', premium: false, icon: '🦈' },
  { id: 'shark-striped', name: 'Striped Shark', color: '#6366f1', premium: false, icon: '🦈' },
  { id: 'octopus', name: 'Octopus', color: '#a855f7', premium: true, price: 1000, icon: '🐙' },
  { id: 'squid', name: 'Squid', color: '#ec4899', premium: true, price: 1000, icon: '🦑' },
  { id: 'turtle', name: 'Turtle', color: '#14b8a6', premium: true, price: 1500, icon: '🐢' },
  { id: 'hammerhead', name: 'Hammerhead', color: '#f59e0b', premium: true, price: 2000, icon: '🔨🦈' },
  { id: 'stingray', name: 'Stingray', color: '#64748b', premium: true, price: 2500, icon: '🐟' },
  { id: 'whale', name: 'Whale', color: '#0ea5e9', premium: true, price: 3000, icon: '🐋' },
  { id: 'dolphin', name: 'Dolphin', color: '#06b6d4', premium: true, price: 2500, icon: '🐬' },
];

export function Shop({ onClose, onSelectSkin, currentSkin }: ShopProps) {
  const [selectedSkin, setSelectedSkin] = useState<SkinType>(currentSkin);

  const handleSelectSkin = (skin: SkinType) => {
    setSelectedSkin(skin);
    onSelectSkin(skin);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-[90vw] max-w-2xl max-h-[80vh] overflow-auto">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Skin Shop</CardTitle>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold mb-2">Basic Skins (Free)</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {SKINS.filter(s => !s.premium).map(skin => (
                  <Button
                    key={skin.id}
                    variant={selectedSkin === skin.id ? 'default' : 'outline'}
                    className="flex flex-col h-auto py-3"
                    onClick={() => handleSelectSkin(skin.id)}
                  >
                    <div 
                      className="w-12 h-12 rounded-full mb-2 flex items-center justify-center text-3xl"
                      style={{ backgroundColor: skin.color }}
                    >
                      {skin.icon}
                    </div>
                    <span className="text-xs">{skin.name}</span>
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold mb-2">Premium Skins</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {SKINS.filter(s => s.premium).map(skin => (
                  <Button
                    key={skin.id}
                    variant={selectedSkin === skin.id ? 'default' : 'outline'}
                    className="flex flex-col h-auto py-3"
                    onClick={() => handleSelectSkin(skin.id)}
                  >
                    <div 
                      className="w-12 h-12 rounded-full mb-2 flex items-center justify-center text-3xl"
                      style={{ backgroundColor: skin.color }}
                    >
                      {skin.icon}
                    </div>
                    <span className="text-xs">{skin.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {skin.price} sardines
                    </span>
                  </Button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Note: Premium skins are available to all players in this demo
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
