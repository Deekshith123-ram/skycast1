import React from 'react';
import loadingBgWebp from '../assets/loading-satellite.webp';
import loadingBgJpg from '../assets/loading-satellite.jpg';

interface LoadingScreenProps {
  isLoading: boolean;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ isLoading }) => {
  return (
    <div
      aria-hidden={!isLoading}
      className={`fixed inset-0 z-50 bg-[#020612] select-none overflow-hidden transition-all duration-700 ease-out ${
        isLoading
          ? 'opacity-100 pointer-events-auto visible'
          : 'opacity-0 pointer-events-none invisible'
      }`}
    >
      {/* Clean Full-Screen Satellite Artwork */}
      <picture className="absolute inset-0 w-full h-full overflow-hidden">
        <source srcSet={loadingBgWebp} type="image/webp" />
        <source srcSet={loadingBgJpg} type="image/jpeg" />
        <img
          src={loadingBgWebp}
          alt=""
          fetchPriority="high"
          loading="eager"
          className="w-full h-full object-cover object-[50%_35%] scale-100 transform-gpu"
        />
      </picture>
    </div>
  );
};
