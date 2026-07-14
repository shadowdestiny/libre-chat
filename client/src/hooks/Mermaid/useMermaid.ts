import { useContext, useMemo, useState } from 'react';
import useSWR from 'swr';
import { Md5 } from 'ts-md5';
import { ThemeContext, isDark } from '@librechat/client';
import type { MermaidConfig } from 'mermaid';
import { inlineFlowchartConfig, sanitizeMermaidSvg, stripMermaidThemeOverrides } from '~/utils/mermaid';

// Constants
const MD5_LENGTH_THRESHOLD = 10_000;
const DEFAULT_ID_PREFIX = 'mermaid-diagram';

// Lazy load mermaid library (~2MB)
let mermaidPromise: Promise<typeof import('mermaid').default> | null = null;

const loadMermaid = () => {
  if (typeof window === 'undefined') {
    return Promise.resolve(null);
  }

  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((mod) => mod.default);
  }

  return mermaidPromise;
};

interface UseMermaidOptions {
  /** Mermaid diagram content */
  content: string;
  /** Unique identifier for this diagram */
  id?: string;
  /** Custom mermaid theme */
  theme?: string;
  /** Custom mermaid configuration */
  config?: Partial<MermaidConfig>;
}

interface UseMermaidReturn {
  /** The rendered SVG string */
  svg: string | undefined;
  /** Loading state */
  isLoading: boolean;
  /** Error object if rendering failed */
  error: Error | undefined;
  /** Whether content is being validated */
  isValidating: boolean;
}

export const useMermaid = ({
  content,
  id = DEFAULT_ID_PREFIX,
  theme: customTheme,
  config,
}: UseMermaidOptions): UseMermaidReturn => {
  const { theme } = useContext(ThemeContext);
  const isDarkMode = isDark(theme);

  // Store last valid SVG for fallback on errors
  const [validContent, setValidContent] = useState<string>('');

  // Generate cache key based on content, theme, and ID
  const cacheKey = useMemo((): string => {
    // For large diagrams, use MD5 hash instead of full content
    const contentHash = content.length < MD5_LENGTH_THRESHOLD ? content : Md5.hashStr(content);

    // Include theme mode in cache key to handle theme switches
    const themeKey = customTheme || (isDarkMode ? 'd' : 'l');

    return [id, themeKey, contentHash].filter(Boolean).join('-');
  }, [content, id, isDarkMode, customTheme]);

  // Generate unique diagram ID (mermaid requires unique IDs in the DOM)
  // Include cacheKey to regenerate when content/theme changes, preventing mermaid internal conflicts
  const diagramId = useMemo(() => {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(7);
    return `${id}-${timestamp}-${random}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, cacheKey]);

  // Build mermaid configuration
  const mermaidConfig = useMemo((): MermaidConfig => {
    // Paleta oficial V10 (Manual Estilos Grupo V10). xyChart/pie necesitan
    // variables propias: las themeVariables generales no controlan ejes ni barras.
    const plotColorPalette = '#003592, #00B0AB, #6BDAD5, #FF6287, #00D992, #FFB615';

    const xyChartLight = {
      backgroundColor: '#FFFFFF',
      titleColor: '#003592',
      dataLabelColor: '#212121',
      xAxisLabelColor: '#212121',
      xAxisTitleColor: '#003592',
      xAxisTickColor: '#606060',
      xAxisLineColor: '#BBBBBB',
      yAxisLabelColor: '#212121',
      yAxisTitleColor: '#003592',
      yAxisTickColor: '#606060',
      yAxisLineColor: '#BBBBBB',
      plotColorPalette,
    };

    const xyChartDark = {
      backgroundColor: '#111827',
      titleColor: '#6BDAD5',
      dataLabelColor: '#E9E8E9',
      xAxisLabelColor: '#E9E8E9',
      xAxisTitleColor: '#6BDAD5',
      xAxisTickColor: '#9CA3AF',
      xAxisLineColor: '#4B5563',
      yAxisLabelColor: '#E9E8E9',
      yAxisTitleColor: '#6BDAD5',
      yAxisTickColor: '#9CA3AF',
      yAxisLineColor: '#4B5563',
      plotColorPalette,
    };

    const v10ThemeVariables: MermaidConfig['themeVariables'] = isDarkMode
      ? {
          primaryColor: '#003592',
          primaryTextColor: '#ffffff',
          primaryBorderColor: '#00B0AB',
          lineColor: '#6BDAD5',
          secondaryColor: '#00B0AB',
          tertiaryColor: '#1f2937',
          background: '#111827',
          mainBkg: '#1f2937',
          textColor: '#E9E8E9',
          pie1: '#003592',
          pie2: '#00B0AB',
          pie3: '#6BDAD5',
          pie4: '#FF6287',
          pie5: '#00D992',
          pie6: '#FFB615',
          pieTitleTextColor: '#E9E8E9',
          pieSectionTextColor: '#ffffff',
          pieLegendTextColor: '#E9E8E9',
          xyChart: xyChartDark,
        }
      : {
          primaryColor: '#003592',
          primaryTextColor: '#ffffff',
          primaryBorderColor: '#003592',
          lineColor: '#00B0AB',
          secondaryColor: '#6BDAD5',
          tertiaryColor: '#E1E0DC',
          background: '#FFFFFF',
          mainBkg: '#FFFFFF',
          textColor: '#212121',
          pie1: '#003592',
          pie2: '#00B0AB',
          pie3: '#6BDAD5',
          pie4: '#FF6287',
          pie5: '#00D992',
          pie6: '#FFB615',
          pieTitleTextColor: '#003592',
          pieSectionTextColor: '#ffffff',
          pieLegendTextColor: '#212121',
          xyChart: xyChartLight,
        };

    return {
      startOnLoad: false,
      theme: (customTheme as MermaidConfig['theme']) || 'base',
      ...config,
      flowchart: { ...inlineFlowchartConfig, ...config?.flowchart, htmlLabels: false },
      // Lock V10 palette after config so callers cannot wash out xyChart contrast
      themeVariables: v10ThemeVariables,
      // Security hardening: MUST come after ...config spread to prevent override
      securityLevel: 'strict',
      maxTextSize: config?.maxTextSize ?? 50000,
      maxEdges: config?.maxEdges ?? 500,
    };
  }, [customTheme, isDarkMode, config]);

  // Fetch/render function
  const fetchSvg = async (): Promise<string> => {
    // SSR guard
    if (typeof window === 'undefined') {
      return '';
    }

    try {
      // Load mermaid library (cached after first load)
      const mermaidInstance = await loadMermaid();

      if (!mermaidInstance) {
        throw new Error('Failed to load mermaid library');
      }

      const diagramContent = stripMermaidThemeOverrides(content);

      // Validate syntax first and capture detailed error
      try {
        await mermaidInstance.parse(diagramContent);
      } catch (parseError) {
        // Extract meaningful error message from mermaid's parse error
        let errorMessage = 'Invalid mermaid syntax';
        if (parseError instanceof Error) {
          errorMessage = parseError.message;
        } else if (typeof parseError === 'string') {
          errorMessage = parseError;
        }

        throw new Error(errorMessage);
      }

      // Initialize with config
      mermaidInstance.initialize(mermaidConfig);

      // Render to SVG
      const { svg } = await mermaidInstance.render(diagramId, diagramContent);

      const sanitizedSvg = sanitizeMermaidSvg(svg);

      // Store as last valid content
      setValidContent(sanitizedSvg);

      return sanitizedSvg;
    } catch (error) {
      console.error('Mermaid rendering error:', error);

      // Return last valid content if available (graceful degradation)
      if (validContent) {
        return validContent;
      }

      throw error;
    }
  };

  // Use SWR for caching and revalidation
  const { data, error, isLoading, isValidating } = useSWR<string, Error>(cacheKey, fetchSvg, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    dedupingInterval: 3000,
    errorRetryCount: 2,
    errorRetryInterval: 1000,
    shouldRetryOnError: true,
  });

  return {
    svg: data,
    isLoading,
    error,
    isValidating,
  };
};

export default useMermaid;
