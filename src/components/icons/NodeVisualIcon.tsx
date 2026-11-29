import type { CSSProperties } from 'react';
import { useMemo } from 'react';
import {
  ARCHETYPE_STYLES,
  NodeLike,
  resolveNodeArchetype,
  VisualArchetype,
} from '../../services/nodeIcons';

interface NodeVisualIconProps {
  node: NodeLike;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<NodeVisualIconProps['size']>, string> = {
  xs: 'w-5 h-5 rounded',
  sm: 'w-7 h-7 rounded-md',
  md: 'w-9 h-9 rounded-lg',
  lg: 'w-11 h-11 rounded-xl',
};

const SVG_SIZES: Record<NonNullable<NodeVisualIconProps['size']>, string> = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
};

function ArchetypeGlyph({
  archetype,
  className,
}: {
  archetype: VisualArchetype;
  className: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {renderArchetypeElements(archetype)}
    </svg>
  );
}

function renderArchetypeElements(archetype: VisualArchetype) {
  switch (archetype) {
    case 'id_card':
      return (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <circle cx="8" cy="11" r="1.8" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M5.5 15.5c.6-1.2 1.5-1.7 2.5-1.7s1.9.5 2.5 1.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <path d="M13 9.5h5M13 12.5h5M13 15.5h3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'foreign_passport':
      return (
        <>
          <rect x="5" y="3" width="14" height="18" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <circle cx="12" cy="10.5" r="3" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M9.5 10.5h5M12 8v5" stroke="currentColor" strokeWidth="1.2" />
          <path d="M8.5 16.5h7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'residence_permit':
      return (
        <>
          <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M8 11.5l4-3.5 4 3.5v4.5H8z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'citizenship':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M12 3.5a11 11 0 0 0 0 17M12 3.5a11 11 0 0 1 0 17M4.5 9.5h15M4.5 14.5h15" stroke="currentColor" strokeWidth="1.3" fill="none" />
        </>
      );
    case 'military':
      return (
        <>
          <path d="M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <path d="M12 7.5l1.2 2.5 2.8.4-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.8-.4z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'ecp_signature':
      return (
        <>
          <rect x="6" y="10" width="12" height="10" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M9.5 15l1.8 1.8 3.2-3.3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'voter':
      return (
        <>
          <rect x="4" y="10" width="16" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M8 10V5.5h8V10M7.5 13h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <path d="M10 15.5l1.5 1.5 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'birth_cert':
      return (
        <>
          <rect x="4" y="3.5" width="16" height="17" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <circle cx="12" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M8 15.5h8M9.5 18h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'marriage_cert':
      return (
        <>
          <rect x="3.5" y="4" width="17" height="16" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <circle cx="10" cy="11.5" r="2.8" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <circle cx="14" cy="11.5" r="2.8" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M8 16.5h8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'divorce_cert':
      return (
        <>
          <rect x="3.5" y="4" width="17" height="16" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <circle cx="8.8" cy="11.5" r="2.4" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <circle cx="15.2" cy="11.5" r="2.4" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M12 8.5v6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'death_cert':
      return (
        <>
          <rect x="4.5" y="3.5" width="15" height="17" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M14.5 17.5l3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'name_change':
      return (
        <>
          <path d="M5 4h10l4 4v12H5z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <path d="M9 12h6M9 15.5h4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M14 9l2-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'real_estate':
      return (
        <>
          <path d="M4 11l8-6.5L20 11v8.5H4z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <rect x="9.5" y="13.5" width="5" height="6" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </>
      );
    case 'land_parcel':
      return (
        <>
          <path d="M4 6.5l5.5-2 5 2 5.5-2v13l-5.5 2-5-2-5.5 2z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <path d="M9.5 4.5v13M14.5 6.5v13" stroke="currentColor" strokeWidth="1.3" />
        </>
      );
    case 'building_permit':
      return (
        <>
          <path d="M5 20V8l7-4 7 4v12M3.5 20h17" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <path d="M9 11h2M13 11h2M9 15h2M13 15h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'notary':
      return (
        <>
          <path d="M9 5h6a2 2 0 0 1 1.6 3.2L15 11v3h3v3H6v-3h3v-3L7.4 8.2A2 2 0 0 1 9 5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" fill="none" />
          <path d="M5 20h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </>
      );
    case 'inheritance':
      return (
        <>
          <circle cx="8.5" cy="14" r="3.5" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M11 11.5L18.5 4M16 6.5l2.5 2.5M14 8.5l2 2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </>
      );
    case 'company_reg':
      return (
        <>
          <rect x="4" y="7" width="16" height="13" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 12h16" stroke="currentColor" strokeWidth="1.6" fill="none" />
        </>
      );
    case 'tax_form':
      return (
        <>
          <rect x="5" y="3.5" width="14" height="17" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M9 15l6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="9.5" cy="9.5" r="1" fill="currentColor" />
          <circle cx="14.5" cy="14.5" r="1" fill="currentColor" />
        </>
      );
    case 'license':
      return (
        <>
          <circle cx="12" cy="9.5" r="5" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M9.5 14l-1.5 6 4-2 4 2-1.5-6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" fill="none" />
          <path d="M10.2 9.5l1.3 1.3 2.5-2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </>
      );
    case 'customs':
      return (
        <>
          <rect x="3.5" y="6.5" width="17" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M8 6.5v12M12 6.5v12M16 6.5v12M3.5 10.5h17" stroke="currentColor" strokeWidth="1.3" />
        </>
      );
    case 'bank_finance':
      return (
        <>
          <path d="M3.5 9.5L12 4.5l8.5 5z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <path d="M6.5 9.5v7.5M10 9.5v7.5M14 9.5v7.5M17.5 9.5v7.5M4 19.5h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'med_oms':
      return (
        <>
          <rect x="3.5" y="5" width="17" height="14" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M12 8.5v7M8.5 12h7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </>
      );
    case 'disability_msec':
      return (
        <>
          <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M8 10h8M8 14h5M14.5 14.5l1.5 1.5 2-2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </>
      );
    case 'pension_benefit':
      return (
        <>
          <rect x="4" y="5" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M12 10.2v3.6M10.5 12h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </>
      );
    case 'labor':
      return (
        <>
          <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <circle cx="12" cy="9.5" r="2.2" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M7.5 16.5c.8-1.8 2.4-2.6 4.5-2.6s3.7.8 4.5 2.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </>
      );
    case 'diploma':
      return (
        <>
          <path d="M3 9.5l9-4.5 9 4.5-9 4.5z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <path d="M6.5 11.5v5c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-5M20 10.5v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </>
      );
    case 'driver_license':
      return (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <circle cx="8.5" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M6.5 12h4M8.5 12v2.8M13.5 10h4.5M13.5 13.5h4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'vehicle_reg':
      return (
        <>
          <path d="M5 13l2-5h10l2 5v4.5H5z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <circle cx="8" cy="15" r="1.2" fill="currentColor" />
          <circle cx="16" cy="15" r="1.2" fill="currentColor" />
          <path d="M6.5 17.5v2M17.5 17.5v2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </>
      );
    case 'osago':
      return (
        <>
          <path d="M12 3.5l7 3v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9v-5z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'aviation_drone':
      return (
        <path d="M12 4v16M4 13l8-4 8 4M8.5 19l3.5-2 3.5 2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      );
    case 'ecology_water':
      return (
        <>
          <path d="M12 4c4.5 0 7.5 3.2 7.5 7.5 0 4.8-3.8 8-8 8-3.8 0-6.5-2.8-6.5-6.5 0-4.2 3-9 7-9z" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M9 15.5c1.5-2 3.5-4 6-5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'energy_grid':
      return (
        <path d="M13 3.5L6.5 13H12l-1 7.5 6.5-9.5H12z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
      );
    case 'culture_heritage':
      return (
        <path d="M4.5 8h15M6 8v9.5M10 8v9.5M14 8v9.5M18 8v9.5M4 19.5h16M5.5 8l6.5-4 6.5 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      );
    case 'award_medal':
      return (
        <>
          <circle cx="12" cy="14" r="5" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M8.5 4.5l3.5 5 3.5-5M12 12l.8 1.5 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'application':
      return (
        <>
          <path d="M6 3.5h8l4 4v13H6z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <path d="M9 11h6M9 14.5h6M9 18h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'complaint_appeal':
      return (
        <>
          <path d="M5 4h11l3 3v12H5z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <path d="M12 8.5v4.5M12 15.5v.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </>
      );
    case 'refusal_offense':
      return (
        <>
          <path d="M12 3.5l8 15H4z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <path d="M12 9.5v4.2M12 16v.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'court_writ':
      return (
        <>
          <path d="M12 4v16M7 20h10M5.5 8h13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M5.5 8l-2 5h4zM18.5 8l-2 5h4z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'law_codex':
      return (
        <>
          <path d="M5 4.5h11a2 2 0 0 1 2 2v13H7a2 2 0 0 1-2-2z" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M5 17.5a2 2 0 0 1 2-2h11M9 8.5h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'gis_portal':
      return (
        <>
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M4 12h16M12 4c2.4 2.5 2.4 13.5 0 16M12 4c-2.4 2.5-2.4 13.5 0 16" stroke="currentColor" strokeWidth="1.3" fill="none" />
        </>
      );
    case 'gis_registry':
      return (
        <>
          <ellipse cx="12" cy="6.5" rx="7" ry="2.6" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M5 6.5v11c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-11M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6" stroke="currentColor" strokeWidth="1.6" fill="none" />
        </>
      );
    case 'gis_fiscal':
      return (
        <>
          <rect x="4" y="4.5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="1.7" fill="none" />
          <path d="M8 15v-3M12 15V9M16 15v-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'gis_security':
      return (
        <>
          <path d="M12 3.5l7 3v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9v-5z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
          <circle cx="12" cy="11.5" r="2.2" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </>
      );
    case 'gis_gateway':
      return (
        <>
          <rect x="3.5" y="5.5" width="6.5" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.6" fill="none" />
          <rect x="14" y="5.5" width="6.5" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.6" fill="none" />
          <path d="M10 10h4M10 14h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'seal_top':
    case 'seal_ministry':
      return (
        <>
          <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth="1.6" fill="none" />
          <circle cx="12" cy="12" r="6.2" stroke="currentColor" strokeWidth="1" strokeDasharray="2 1.5" fill="none" />
          <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.4" fill="none" />
          <path d="M12 7.5v2M12 14.5v2M7.5 12h2M14.5 12h2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </>
      );
    case 'seal_court':
      return (
        <>
          <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth="1.6" fill="none" />
          <path d="M12 6.5v11M8.5 17.5h7M7.5 9.5h9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'seal_force':
      return (
        <>
          <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth="1.6" fill="none" />
          <path d="M12 6.8l4.2 1.8v3.2c0 2.7-1.8 4.6-4.2 5.4-2.4-.8-4.2-2.7-4.2-5.4V8.6z" stroke="currentColor" strokeWidth="1.4" fill="none" />
        </>
      );
    case 'seal_finance':
      return (
        <>
          <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth="1.6" fill="none" />
          <path d="M7.5 10.5L12 7.5l4.5 3zM8.5 10.5v4.5M12 10.5v4.5M15.5 10.5v4.5M7.5 16h9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'seal_inspection':
      return (
        <>
          <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth="1.6" fill="none" />
          <circle cx="11.2" cy="11.2" r="3.2" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M13.6 13.6l2.6 2.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'seal_regional':
      return (
        <>
          <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth="1.6" fill="none" />
          <path d="M8 14.5v-4l4-3 4 3v4z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'seal_civic':
      return (
        <>
          <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 1.5" fill="none" />
          <circle cx="12" cy="12" r="3.6" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </>
      );
  }
}

export function NodeVisualIcon({
  node,
  size = 'sm',
  className = '',
}: NodeVisualIconProps) {
  const archetype = useMemo(() => resolveNodeArchetype(node), [node]);
  const spec = ARCHETYPE_STYLES[archetype];

  const colorVars = {
    '--ic-l': spec.accentLight,
    '--ic-d': spec.accentDark,
    '--ic-bg-l': spec.bgLight,
    '--ic-bg-d': spec.bgDark,
  } as CSSProperties;

  return (
    <span
      title={spec.label}
      aria-hidden="true"
      className={`inline-flex items-center justify-center shrink-0 border border-stone-200/90 dark:border-white/12 bg-[var(--ic-bg-l)] dark:bg-[var(--ic-bg-d)] text-[color:var(--ic-l)] dark:text-[color:var(--ic-d)] ${SIZE_CLASSES[size]} ${className}`}
      style={colorVars}
    >
      <ArchetypeGlyph archetype={archetype} className={SVG_SIZES[size]} />
    </span>
  );
}

/**
 * Vector round schematic seal badge for state institutions (Law No. 91-2004 concentric ring + abbreviation).
 */
export function AuthoritySealBadge({
  shortName,
  node,
  compact = false,
}: {
  shortName: string;
  node: NodeLike;
  compact?: boolean;
}) {
  const archetype = useMemo(() => resolveNodeArchetype(node), [node]);
  const spec = ARCHETYPE_STYLES[archetype];

  const initials = useMemo(() => {
    const cleaned = shortName
      .replace(/[«»"()]/g, '')
      .split(/\s+/)
      .filter(Boolean);
    if (cleaned.length === 1) return cleaned[0].slice(0, 4).toUpperCase();
    return cleaned
      .slice(0, 3)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }, [shortName]);

  const colorVars = {
    '--seal-l': spec.accentLight,
    '--seal-d': spec.accentDark,
    '--seal-bg-l': spec.bgLight,
    '--seal-bg-d': spec.bgDark,
  } as CSSProperties;

  return (
    <div
      title={`${spec.label}: ${shortName} (схематическая круглая печать)`}
      className={`relative rounded-full border-2 flex flex-col items-center justify-center shrink-0 bg-[var(--seal-bg-l)] dark:bg-[var(--seal-bg-d)] border-[color:var(--seal-l)] dark:border-[color:var(--seal-d)] text-[color:var(--seal-l)] dark:text-[color:var(--seal-d)] ${
        compact ? 'w-10 h-10' : 'w-12 h-12'
      }`}
      style={colorVars}
    >
      <div className="absolute inset-0.5 rounded-full border border-dashed border-current opacity-45 pointer-events-none" />
      <ArchetypeGlyph
        archetype={archetype}
        className={compact ? 'w-4 h-4' : 'w-5 h-5'}
      />
      <span
        className={`font-bold tracking-wider leading-none font-mono-tabular ${
          compact ? 'text-[6px] mt-0.5' : 'text-[7px] mt-0.5'
        }`}
      >
        {initials}
      </span>
    </div>
  );
}
