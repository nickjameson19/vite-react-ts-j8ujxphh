import React, { useState, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, ContactShadows } from '@react-three/drei';
import { Box, Settings, Palette, Upload, Image as ImageIcon, Maximize, Eye, Share2, Camera } from 'lucide-react';
import * as THREE from 'three';

// 3D გასაშლელი ყუთი
function FoldingBox({ w, h, d, color, foldProgress, textureDataUrl, texScale, texOffsetX, texOffsetY }: any) {
  const [baseTexture, setBaseTexture] = useState<THREE.Texture | null>(null);
  const [textures, setTextures] = useState<any>({});

  useEffect(() => {
    if (textureDataUrl) {
      const img = new window.Image();
      img.src = textureDataUrl;
      img.onload = () => {
        const tx = new THREE.Texture(img);
        tx.colorSpace = THREE.SRGBColorSpace;
        tx.needsUpdate = true;
        setBaseTexture(tx);
      };
    } else {
      setBaseTexture(null);
    }
  }, [textureDataUrl]);

  useEffect(() => {
    if (baseTexture) {
      const flap = 15; 
      const tW = flap + w * 2 + d * 2; 
      const tH = h + d * 2; 

      const makeTx = (fw: number, fh: number, ox: number, oy: number) => {
        const tx = baseTexture.clone();
        const repeatX = fw / (tW * texScale);
        const repeatY = fh / (tH * texScale);
        const offsetX = (ox / tW - 0.5) / texScale + 0.5 + texOffsetX;
        const offsetY = (oy / tH - 0.5) / texScale + 0.5 + texOffsetY;
        tx.repeat.set(repeatX, repeatY);
        tx.offset.set(offsetX, offsetY);
        tx.needsUpdate = true;
        return tx;
      };

      setTextures({
        front: makeTx(w, h, flap + w + d, d),
        back: makeTx(w, h, flap, d),
        left: makeTx(d, h, flap + w, d),
        right: makeTx(d, h, flap + w + d + w, d),
        top: makeTx(w, d, flap + w + d, d + h),
        bottom: makeTx(w, d, flap + w + d, 0)
      });
    } else {
      setTextures({});
    }
  }, [baseTexture, w, h, d, texScale, texOffsetX, texOffsetY]);

  const angle = (foldProgress / 100) * (Math.PI / 2);
  const width = w / 100;
  const height = h / 100;
  const depth = d / 100;

  const getMat = (tex: THREE.Texture | undefined) => (
    <meshStandardMaterial
      key={baseTexture ? baseTexture.uuid : color}
      color={tex ? '#ffffff' : color}
      map={tex || null}
      side={THREE.DoubleSide}
      roughness={0.3}
      metalness={0.2}
    />
  );

  return (
    <group position={[0, 0, depth / 2]}>
      <mesh castShadow receiveShadow><planeGeometry args={[width, height]} />{getMat(textures.front)}</mesh>
      <group position={[-width / 2, 0, 0]} rotation={[0, -angle, 0]}>
        <mesh castShadow receiveShadow position={[-depth / 2, 0, 0]}><planeGeometry args={[depth, height]} />{getMat(textures.left)}</mesh>
      </group>
      <group position={[width / 2, 0, 0]} rotation={[0, angle, 0]}>
        <mesh castShadow receiveShadow position={[depth / 2, 0, 0]}><planeGeometry args={[depth, height]} />{getMat(textures.right)}</mesh>
        <group position={[depth, 0, 0]} rotation={[0, angle, 0]}>
          <mesh castShadow receiveShadow position={[width / 2, 0, 0]}><planeGeometry args={[width, height]} />{getMat(textures.back)}</mesh>
        </group>
      </group>
      <group position={[0, height / 2, 0]} rotation={[-angle, 0, 0]}>
        <mesh castShadow receiveShadow position={[0, depth / 2, 0]}><planeGeometry args={[width, depth]} />{getMat(textures.top)}</mesh>
      </group>
      <group position={[0, -height / 2, 0]} rotation={[angle, 0, 0]}>
        <mesh castShadow receiveShadow position={[0, -depth / 2, 0]}><planeGeometry args={[width, depth]} />{getMat(textures.bottom)}</mesh>
      </group>
    </group>
  );
}

export default function App() {
  const [dim, setDim] = useState({ width: 72, height: 103, depth: 25 });
  const [color, setColor] = useState('#eab308');
  const [fold, setFold] = useState(50);
  const [showGrid, setShowGrid] = useState(true);
  const [textureDataUrl, setTextureDataUrl] = useState<string | null>(null);
  const [texScale, setTexScale] = useState(1);
  const [texOffsetX, setTexOffsetX] = useState(0);
  const [texOffsetY, setTexOffsetY] = useState(0);
  const [copied, setCopied] = useState(false);

  // გაზიარების ფუნქცია
  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // სურათის გადაღების ფუნქცია
  const takeScreenshot = () => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const link = document.createElement('a');
      link.download = 'box-design-nj29.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setTextureDataUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', backgroundColor: '#f8f9fa', fontFamily: 'sans-serif' }}>
      
      {/* ზედა მარჯვენა ღილაკების პანელი (როგორც სურათზე) */}
      <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 100, display: 'flex', gap: '10px' }}>
        <button 
          onClick={takeScreenshot}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 15px', backgroundColor: 'white', border: '1px solid #ddd', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}
        >
          <Camera size={18} /> გადაიღე ფოტო
        </button>
        
        <button 
          onClick={handleShare}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 15px', backgroundColor: copied ? '#22c55e' : 'white', color: copied ? 'white' : 'black', border: '1px solid #ddd', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', boxShadow: '0 2px 5px rgba(0,0,0,0.1)', transition: '0.3s' }}
        >
          <Share2 size={18} /> {copied ? 'ლინკი დაკოპირდა!' : 'გაზიარება'}
        </button>
      </div>

      <div style={{ width: '320px', padding: '24px', background: 'white', borderRight: '1px solid #ddd', display: 'flex', flexDirection: 'column', overflowY: 'auto', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '25px' }}>
          <Box color="#7c3aed" /> 
          <strong style={{ fontSize: '18px' }}>BOX PRO STUDIO <span style={{ fontSize: '10px', backgroundColor: '#7c3aed', color: 'white', padding: '2px 5px', borderRadius: '4px' }}>NJ29</span></strong>
        </div>

        <div style={{ background: '#f3f4f6', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
          <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 'bold', marginBottom: '10px' }}>
            <span>გაშლა / დაკეცვა</span>
            <span style={{ color: '#7c3aed' }}>{fold}%</span>
          </label>
          <input type="range" min="0" max="100" value={fold} onChange={(e) => setFold(Number(e.target.value))} style={{ width: '100%', cursor: 'pointer' }} />
        </div>

        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ fontSize: '12px', color: '#888', marginBottom: '15px' }}><Eye size={14} style={{verticalAlign: 'middle'}}/> ვიზუალი</h3>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', cursor: 'pointer' }}>
            <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} /> იატაკის ბადე
          </label>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ fontSize: '12px', color: '#888', marginBottom: '15px' }}><Settings size={14} style={{verticalAlign: 'middle'}}/> ზომები (მმ)</h3>
          {['width', 'height', 'depth'].map((k) => (
            <div key={k} style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '11px', color: '#888' }}>{k.toUpperCase()}</label>
              <input type="number" value={(dim as any)[k]} onChange={(e) => setDim({ ...dim, [k]: Number(e.target.value) })} style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '6px' }} />
            </div>
          ))}
        </div>

        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ fontSize: '12px', color: '#888', marginBottom: '15px' }}><Palette size={14} style={{verticalAlign: 'middle'}}/> ფერი</h3>
          <input type="color" value={color} onChange={(e) => { setColor(e.target.value); setTextureDataUrl(null); }} style={{ width: '100%', height: '40px', border: 'none', borderRadius: '6px', cursor: 'pointer' }} />
        </div>

        <div>
          <h3 style={{ fontSize: '12px', color: '#888', marginBottom: '15px' }}><ImageIcon size={14} style={{verticalAlign: 'middle'}}/> დიზაინი</h3>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%', padding: '12px', backgroundColor: '#f3f4f6', border: '1px dashed #ccc', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>
            <Upload size={16} /> ატვირთე სურათი
            <input type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />
          </label>
          
          {textureDataUrl && (
            <div style={{ marginTop: '15px', padding: '15px', backgroundColor: '#eff6ff', borderRadius: '8px' }}>
              <h4 style={{ fontSize: '11px', color: '#1e40af', marginBottom: '10px' }}><Maximize size={12} /> მორგება</h4>
              <input type="range" min="0.5" max="2" step="0.01" value={texScale} onChange={(e) => setTexScale(Number(e.target.value))} style={{ width: '100%', marginBottom: '10px' }} />
              <input type="range" min="-0.5" max="0.5" step="0.01" value={texOffsetX} onChange={(e) => setTexOffsetX(Number(e.target.value))} style={{ width: '100%', marginBottom: '10px' }} />
              <input type="range" min="-0.5" max="0.5" step="0.01" value={texOffsetY} onChange={(e) => setTexOffsetY(Number(e.target.value))} style={{ width: '100%' }} />
            </div>
          )}
        </div>
      </div>

      <div style={{ flex: 1, position: 'relative', cursor: 'grab' }}>
        <Canvas shadows gl={{ preserveDrawingBuffer: true }}>
          <PerspectiveCamera makeDefault position={[4, 4, 5]} fov={45} />
          <OrbitControls makeDefault />
          <ambientLight intensity={1.5} />
          <spotLight position={[10, 15, 10]} angle={0.3} penumbra={1} intensity={2.5} castShadow />
          <Environment preset="city" />
          <FoldingBox w={dim.width} h={dim.height} d={dim.depth} color={color} foldProgress={fold} textureDataUrl={textureDataUrl} texScale={texScale} texOffsetX={texOffsetX} texOffsetY={texOffsetY} />
          <ContactShadows position={[0, -1.5, 0]} opacity={0.75} scale={20} blur={2} far={4.5} color="#000000" />
          {showGrid && <gridHelper args={[20, 20, 0xdddddd, 0xeeeeee]} position={[0, -1.51, 0]} />}
        </Canvas>
      </div>
    </div>
  );
}