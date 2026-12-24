import React, { useEffect, useState } from 'react';
import { firstFocus, photoCount, photoUrl, thumbUrl } from 'data/media';
import { birdName } from 'helpers/birds';
import { Bird } from 'types/bird';

type Props = { bird: Bird; index?: number; width: number; height: number; large?: boolean; alt?: string; className?: string; focus?: number[] };

const Photo: React.FC<Props> = ({ bird, index = 0, width, height, large, alt, className, focus = index === 0 ? firstFocus(bird.eBird) : [] }) => {
  const [failed, setFailed] = useState(false);
  const src = large ? photoUrl(bird.eBird, index) : thumbUrl(bird.eBird, index);
  useEffect(() => { setFailed(false); }, [src]);
  if (failed || index >= photoCount(bird.eBird)) return <span className="no-photo" style={{ aspectRatio: `${width} / ${height}` }}>No photo yet</span>;
  const [x = 0.5, y = 0.5] = focus;
  return <img className={className} style={{ objectPosition: `${x * 100}% ${y * 100}%` }} src={src} width={width} height={height} loading={large ? 'eager' : 'lazy'} alt={alt ?? birdName(bird)} onError={() => setFailed(true)} />;
};
export default Photo;
