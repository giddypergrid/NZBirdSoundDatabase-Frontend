import React, { useEffect, useState } from 'react';
import { photoCount, photoUrl, thumbUrl } from 'data/media';
import { birdName } from 'helpers/birds';
import { Bird } from 'types/bird';

type Props = { bird: Bird; index?: number; width: number; height: number; large?: boolean; alt?: string; className?: string };

const Photo: React.FC<Props> = ({ bird, index = 0, width, height, large, alt, className }) => {
  const [failed, setFailed] = useState(false);
  const src = large ? photoUrl(bird.eBird, index) : thumbUrl(bird.eBird, index);
  useEffect(() => { setFailed(false); }, [src]);
  if (failed || index >= photoCount(bird.eBird)) return <span className="no-photo" style={{ aspectRatio: `${width} / ${height}` }}>No photo yet</span>;
  return <img className={className} src={src} width={width} height={height} loading={large ? 'eager' : 'lazy'} alt={alt ?? birdName(bird)} onError={() => setFailed(true)} />;
};
export default Photo;
