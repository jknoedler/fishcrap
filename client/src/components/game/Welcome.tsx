import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ShoppingBag } from 'lucide-react';
import { Shop } from './Shop';
import type { SkinType } from '@shared/game-types';

interface WelcomeProps {
  onJoin: (skin: SkinType, nickname: string) => void;
  connected: boolean;
}

const RANDOM_COLORS: SkinType[] = ['shark-blue', 'shark-red', 'shark-green', 'shark-striped'];

export function Welcome({ onJoin, connected }: WelcomeProps) {
  const [nickname, setNickname] = useState('');
  const [showShop, setShowShop] = useState(false);
  const [selectedSkin, setSelectedSkin] = useState<SkinType | null>(null);

  console.log('Welcome component render - connected:', connected);
  
  const handleJoin = () => {
    console.log('🚀 WELCOME COMPONENT - handleJoin called');
    console.log('Connected:', connected);
    console.log('Selected skin:', selectedSkin);
    console.log('Nickname:', nickname);
    
    // Use selected skin from shop, or randomly select a color
    const skin = selectedSkin || RANDOM_COLORS[Math.floor(Math.random() * RANDOM_COLORS.length)];
    console.log('Calling onJoin with skin:', skin, 'nickname:', nickname || 'Shark');
    onJoin(skin, nickname || 'Shark');
    console.log('onJoin called successfully');
  };

  const handleSelectSkin = (skin: SkinType) => {
    setSelectedSkin(skin);
    setShowShop(false);
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-b from-cyan-900 to-blue-950 flex items-center justify-center">
      {/* Shop button in top right */}
      <div className="fixed top-4 right-4 z-20">
        <Button
          onClick={() => setShowShop(true)}
          className="bg-purple-600 hover:bg-purple-700"
        >
          <ShoppingBag className="h-4 w-4 mr-2" />
          Shop
        </Button>
      </div>

      <Card className="w-[90vw] max-w-md">
        <CardHeader>
          <CardTitle className="text-3xl text-center">🦈 Shark Battle</CardTitle>
          <CardDescription className="text-center">
            Eat sardines, grow bigger, and dominate the ocean!
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="nickname">Nickname</Label>
            <Input
              id="nickname"
              type="text"
              placeholder="Enter your nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={15}
              className="mt-1"
            />
          </div>
          
          {selectedSkin && (
            <div className="bg-purple-100 border border-purple-300 rounded-lg p-3 text-center">
              <p className="text-sm font-medium text-purple-900">
                Premium skin selected: {selectedSkin.replace('-', ' ').toUpperCase()}
              </p>
            </div>
          )}
          
          <Button 
            className="w-full" 
            size="lg"
            onClick={handleJoin}
            disabled={!connected}
          >
            {connected ? 'Launch Game' : 'Connecting...'}
          </Button>
          
          <p className="text-xs text-muted-foreground text-center">
            {selectedSkin 
              ? 'Click Shop to change your premium skin!' 
              : 'A random shark color will be assigned to you. Unlock premium skins in the shop!'}
          </p>

          <div className="text-xs text-muted-foreground space-y-1">
            <p>• Move your mouse to control your shark (faster mouse = faster swim)</p>
            <p>• Press SPACE for speed boost (burns 1 sardine)</p>
            <p>• Eat sardines to grow bigger</p>
            <p>• Larger sharks can consume smaller sharks (30% overlap)</p>
            <p>• Hide in coral reefs for protection</p>
            <p>• Collect power-ups: magnet, speed, shield, size boost</p>
          </div>
        </CardContent>
      </Card>

      {/* Shop modal */}
      {showShop && (
        <Shop
          onClose={() => setShowShop(false)}
          onSelectSkin={handleSelectSkin}
          currentSkin={selectedSkin || 'shark-blue'}
        />
      )}
    </div>
  );
}
