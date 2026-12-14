import React from 'react';
import Image from 'next/image';

interface OmniStockLogoProps {
  variant?: 'full' | 'icon' | 'text';
  theme?: 'dark' | 'light'; // dark = for dark backgrounds (OMNI in white), light = for light backgrounds (OMNI in navy)
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showSubtitle?: boolean;
  subtitle?: string;
}

export function OmniStockLogo({
  variant = 'full',
  theme = 'light',
  size = 'md',
  className = '',
  showSubtitle = false,
  subtitle = 'Gestão Inteligente para Distribuidoras',
}: OmniStockLogoProps) {
  // Configurações de dimensão
  const sizeConfig = {
    xs: {
      iconSize: 22,
      textSize: 'text-sm',
      subSize: 'text-[9px]',
      gap: 'gap-1.5',
    },
    sm: {
      iconSize: 28,
      textSize: 'text-base',
      subSize: 'text-[10px]',
      gap: 'gap-2',
    },
    md: {
      iconSize: 36,
      textSize: 'text-xl',
      subSize: 'text-xs',
      gap: 'gap-2.5',
    },
    lg: {
      iconSize: 48,
      textSize: 'text-2xl sm:text-3xl',
      subSize: 'text-xs sm:text-sm',
      gap: 'gap-3',
    },
    xl: {
      iconSize: 64,
      textSize: 'text-3xl sm:text-4xl',
      subSize: 'text-sm sm:text-base',
      gap: 'gap-3.5',
    },
  }[size];

  // Render do símbolo (Ícone OmniStock)
  const renderIcon = () => (
    <div
      className="relative shrink-0 rounded-full overflow-hidden shadow-sm flex items-center justify-center transition-transform hover:scale-105"
      style={{
        width: sizeConfig.iconSize,
        height: sizeConfig.iconSize,
      }}
    >
      <Image
        src="/brand/logo-icon.jpg"
        alt="OmniStock Logo Ícone"
        width={sizeConfig.iconSize * 2}
        height={sizeConfig.iconSize * 2}
        className="w-full h-full object-cover rounded-full"
        priority
      />
    </div>
  );

  // Render do texto tipográfico oficial OmniStock
  const renderText = () => (
    <div className="flex flex-col leading-none select-none">
      <div className={`font-extrabold tracking-tight ${sizeConfig.textSize} flex items-center`}>
        {/* OMNI: Branco no tema escuro, Navy no tema claro */}
        <span
          className={
            theme === 'dark'
              ? 'text-white'
              : 'text-[#0F2847]'
          }
          style={{ letterSpacing: '-0.03em' }}
        >
          OMNI
        </span>
        {/* STOCK: Laranja Vibrante Oficial */}
        <span
          className="text-[#FF5F15]"
          style={{ letterSpacing: '-0.03em' }}
        >
          STOCK
        </span>
      </div>
      {showSubtitle && (
        <span
          className={`mt-0.5 font-medium tracking-normal ${sizeConfig.subSize} ${
            theme === 'dark' ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {subtitle}
        </span>
      )}
    </div>
  );

  if (variant === 'icon') {
    return <div className={`inline-flex items-center ${className}`}>{renderIcon()}</div>;
  }

  if (variant === 'text') {
    return <div className={`inline-flex items-center ${className}`}>{renderText()}</div>;
  }

  return (
    <div className={`inline-flex items-center ${sizeConfig.gap} ${className}`}>
      {renderIcon()}
      {renderText()}
    </div>
  );
}

export default OmniStockLogo;
