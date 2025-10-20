import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Search, RotateCcw, Box, ListChecks, DollarSign, ChevronDown } from 'lucide-react';

// --- CONSTANTS ---
const PRICING_OPTIONS = {
  PAID: 0,
  FREE: 1,
  VIEW_ONLY: 2
};

const SORT_OPTIONS = {
  ITEM_NAME: 'itemName',
  HIGHER_PRICE: 'higherPrice',
  LOWER_PRICE: 'lowerPrice'
};

const ITEMS_PER_PAGE = 12;
const MAX_PRICE = 999;

// --- UTILITY COMPONENTS ---

// Custom Dual-Thumb Range Slider Component
const DualRangeSlider = ({ min, max, value, onChange, disabled }) => {
  const [minVal, maxVal] = value;
  const minRange = useRef(null);
  const maxRange = useRef(null);
  const range = useRef(null);

  // Convert to percentage for visual range fill
  const getPercent = useCallback(
    (val) => Math.round(((val - min) / (max - min)) * 100),
    [min, max]
  );

  useEffect(() => {
    if (minRange.current) {
      const minPercent = getPercent(minVal);
      const maxPercent = getPercent(maxVal);

      if (range.current) {
        range.current.style.left = `${minPercent}%`;
        range.current.style.width = `${maxPercent - minPercent}%`;
      }
    }
  }, [minVal, maxVal, getPercent]);

  // Handle onChange for min slider
  const handleMinChange = (e) => {
    // Prevent min from exceeding max
    const newMinVal = Math.min(Number(e.target.value), maxVal);
    onChange([newMinVal, maxVal]);
  };

  // Handle onChange for max slider
  const handleMaxChange = (e) => {
    // Prevent max from falling below min
    const newMaxVal = Math.max(Number(e.target.value), minVal);
    onChange([minVal, newMaxVal]);
  };

  const trackColor = disabled ? 'bg-gray-700' : 'bg-green-500';

  return (
    <div className={`relative h-10 flex items-center ${disabled ? 'opacity-50' : ''}`}>
      {/* Visual Track */}
      <div className="absolute w-full h-1 bg-gray-700 rounded-full" />
      {/* Filled Range */}
      <div
        ref={range}
        className={`absolute h-1 rounded-full ${trackColor}`}
        style={{ zIndex: 1 }}
      />
      
      {/* Min Slider (Base: ensures interaction) */}
      <input
        type="range"
        min={min}
        max={max}
        value={minVal}
        ref={minRange}
        onChange={handleMinChange}
        disabled={disabled}
        className="w-full absolute top-0 h-10 bg-transparent appearance-none pointer-events-none z-30
                  [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-green-500 [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:cursor-pointer 
                  [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-green-500 [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:cursor-pointer"
      />
      {/* Max Slider (Overlay: ensures interaction) */}
      <input
        type="range"
        min={min}
        max={max}
        value={maxVal}
        ref={maxRange}
        onChange={handleMaxChange}
        disabled={disabled}
        className="w-full absolute top-0 h-10 bg-transparent appearance-none pointer-events-none z-30
                  [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-green-500 [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:cursor-pointer 
                  [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-green-500 [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:cursor-pointer"
      />
    </div>
  );
};

// --- MAIN APP COMPONENT ---
export default function App() {
  const [allContent, setAllContent] = useState([]);
  const [displayedContent, setDisplayedContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  
  // --- URL Synchronization Logic ---
  const updateURL = useCallback((newFilters) => {
    // Create new search parameters object
    const params = new URLSearchParams();

    // 1. Pricing
    if (newFilters.pricing.length > 0) {
      params.set('pricing', newFilters.pricing.join(','));
    }
    // 2. Keyword
    if (newFilters.keyword) {
      params.set('keyword', newFilters.keyword);
    }
    // 3. Sort By (only save if not the default)
    if (newFilters.sortBy !== SORT_OPTIONS.ITEM_NAME) {
      params.set('sortBy', newFilters.sortBy);
    }
    // 4. Price Range (only save if PAID is selected OR the range is not default [0, 999])
    const [minRange, maxRange] = newFilters.priceRange;
    if (newFilters.pricing.includes(PRICING_OPTIONS.PAID) || minRange !== 0 || maxRange !== MAX_PRICE) {
         params.set('priceRange', newFilters.priceRange.join(','));
    }
    
    // Update the URL without reloading the page
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    // Use history.pushState to update URL/history without causing a hard reload
    window.history.pushState(newFilters, '', newUrl);

  }, []);

  // Universal handler to update state and URL
  const updateFilters = useCallback((newFilters) => {
    setFilters(newFilters);
    updateURL(newFilters);
  }, [updateURL]);

  // Initialize state by reading URL parameters once (persistence on initial load)
  const [filters, setFilters] = useState(() => {
      const params = new URLSearchParams(window.location.search);
      
      const pricingParam = params.get('pricing');
      const pricingFromUrl = pricingParam ? pricingParam.split(',').filter(Boolean).map(Number) : [];

      const priceRangeParam = params.get('priceRange');
      let priceRangeFromUrl = [0, MAX_PRICE];
      if (priceRangeParam) {
          const parsedRange = priceRangeParam.split(',').map(Number);
          if (parsedRange.length === 2 && !isNaN(parsedRange[0]) && !isNaN(parsedRange[1])) {
              priceRangeFromUrl = parsedRange;
          }
      }

      return {
          // The pricing filter should be an array of numbers
          pricing: pricingFromUrl,
          keyword: params.get('keyword') || '',
          sortBy: params.get('sortBy') || SORT_OPTIONS.ITEM_NAME,
          // The price range should be an array of two numbers
          priceRange: priceRangeFromUrl
      };
  });
  
  const observer = useRef();

  // --- Data Fetching ---
  useEffect(() => {
    setLoading(true);
    fetch('https://closet-recruiting-api.azurewebsites.net/api/data')
      .then(res => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
      })
      .then(data => {
        setAllContent(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching data from API:', err);
        setAllContent([]);
        setLoading(false);
      });
  }, []);

  // --- Filtering and Sorting Logic (Optimized with useMemo) ---
  const filteredContent = useMemo(() => {
    let result = [...allContent];

    // Destructure filters for cleaner use
    const { pricing, keyword, sortBy, priceRange } = filters;
    
    // 1. Pricing filter
    if (pricing.length > 0) {
      result = result.filter(item => pricing.includes(item.pricingOption));
    }

    // 2. Price range filter
    const [minPrice, maxPrice] = priceRange;
    
    // Check if the price range filter should be actively applied
    const isPaidFilterActive = pricing.includes(PRICING_OPTIONS.PAID);
    const isPriceRangeNonDefault = minPrice !== 0 || maxPrice !== MAX_PRICE;
    
    if (isPaidFilterActive || isPriceRangeNonDefault) {
      result = result.filter(item => {
        // Only paid items are subjected to price range filtering
        if (item.pricingOption === PRICING_OPTIONS.PAID) {
            // Apply the range filter to paid items
            return item.price >= minPrice && item.price <= maxPrice;
        }
        // Other item types (FREE, VIEW_ONLY) are already filtered by the pricing filter (step 1)
        // If they passed step 1, they pass this filter too, as they don't have a price.
        return true; 
      });
    }


    // 3. Keyword search
    if (keyword) {
      const lowerKeyword = keyword.toLowerCase();
      result = result.filter(item =>
        // Safely access properties and check for keyword
        (item.creator || '').toLowerCase().includes(lowerKeyword) ||
        (item.title || '').toLowerCase().includes(lowerKeyword)
      );
    }

    // 4. Sort
    result.sort((a, b) => {
      switch (sortBy) {
        case SORT_OPTIONS.HIGHER_PRICE:
          // Treat non-paid items as 0 for consistent sorting
          const priceA_High = a.pricingOption === PRICING_OPTIONS.PAID ? (a.price || 0) : 0;
          const priceB_High = b.pricingOption === PRICING_OPTIONS.PAID ? (b.price || 0) : 0;
          return priceB_High - priceA_High;
        case SORT_OPTIONS.LOWER_PRICE:
          const priceA_Low = a.pricingOption === PRICING_OPTIONS.PAID ? (a.price || 0) : 0;
          const priceB_Low = b.pricingOption === PRICING_OPTIONS.PAID ? (b.price || 0) : 0;
          return priceA_Low - priceB_Low;
        case SORT_OPTIONS.ITEM_NAME:
        default:
          // Defensive coding: ensures no 'undefined' for localeCompare
          const titleA = a.title || '';
          const titleB = b.title || '';
          return titleA.localeCompare(titleB);
      }
    });

    return result;
  }, [allContent, filters]);

  // --- Pagination Initialization ---
  useEffect(() => {
    setPage(1);
    setDisplayedContent(filteredContent.slice(0, ITEMS_PER_PAGE));
    setHasMore(filteredContent.length > ITEMS_PER_PAGE);
  }, [filteredContent]);

  // --- Infinite Scroll Load More ---
  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    
    setLoadingMore(true);
    // Simulate API delay for a smoother loading experience
    setTimeout(() => {
      const nextPage = page + 1;
      const start = page * ITEMS_PER_PAGE;
      const end = start + ITEMS_PER_PAGE;
      const newItems = filteredContent.slice(start, end);
      
      setDisplayedContent(prev => [...prev, ...newItems]);
      setPage(nextPage);
      setHasMore(end < filteredContent.length);
      setLoadingMore(false);
    }, 400);
  }, [page, filteredContent, loadingMore, hasMore]);

  // --- Intersection Observer for Infinite Scroll ---
  const lastItemRef = useCallback(node => {
    if (loadingMore) return;
    if (observer.current) observer.current.disconnect();
    
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        loadMore();
      }
    }, { threshold: 0.8 }); // Adjust threshold for better triggering
    
    if (node) observer.current.observe(node);
  }, [loadingMore, hasMore, loadMore]);

  // --- Handler Functions ---
  const handlePricingChange = (option) => {
    setFilters(prev => {
        const newPricing = prev.pricing.includes(option)
            ? prev.pricing.filter(p => p !== option)
            : [...prev.pricing, option];
            
        // If PAID is unchecked, reset price range to default for state consistency
        const newPriceRange = newPricing.includes(PRICING_OPTIONS.PAID)
            ? prev.priceRange
            : [0, MAX_PRICE];
            
        const newFilters = { ...prev, pricing: newPricing, priceRange: newPriceRange };
        updateURL(newFilters); // IMPORTANT: Update URL on filter change
        return newFilters;
    });
  };

  const handleReset = () => {
    const defaultFilters = {
      pricing: [],
      keyword: '',
      sortBy: SORT_OPTIONS.ITEM_NAME,
      priceRange: [0, MAX_PRICE]
    };
    updateFilters(defaultFilters); // Use the URL-syncing handler
  };

  const isPaidSelected = filters.pricing.includes(PRICING_OPTIONS.PAID);
  
  // Function to update the price range
  const handlePriceRangeChange = useCallback(([minVal, maxVal]) => {
    // Update the filters using the URL-syncing handler
    setFilters(prev => {
        const newFilters = { ...prev, priceRange: [minVal, maxVal] };
        updateURL(newFilters);
        return newFilters;
    });
  }, [updateURL]);
  
  // Function to update sort option
  const handleSortChange = useCallback((e) => {
    const newSortBy = e.target.value;
    updateFilters(prev => ({ ...prev, sortBy: newSortBy }));
  }, [updateFilters]);

  // Function to update keyword search
  const handleKeywordChange = useCallback((e) => {
    const newKeyword = e.target.value;
    updateFilters(prev => ({ ...prev, keyword: newKeyword }));
  }, [updateFilters]);

  return (
    <div className="min-h-screen bg-[#1E2328] text-white font-inter">
      {/* Header */}
      <header className="bg-black/20 p-4 border-b border-[#3c4046]">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold text-green-500">CONNECT</h1>
          <span className="bg-green-600 text-white text-xs font-semibold px-3 py-1 rounded">
            REQUIRED FEATURE
          </span>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        
        {/* Search Bar */}
        <div className="relative mb-8 p-4 bg-[#282C31] rounded-lg shadow-lg border border-[#3c4046]">
          <div className="flex items-center">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Find the items you're looking for..."
              value={filters.keyword}
              onChange={handleKeywordChange}
              className="w-full pl-10 pr-4 py-3 bg-[#1E2328] text-white border border-[#3c4046] rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
            <button className="p-3 ml-3 text-gray-400 hover:text-green-500 transition">
              <Search size={24} />
            </button>
          </div>
        </div>

        {/* Filters and Sorting Container */}
        <div className="bg-[#282C31] rounded-lg shadow-lg p-5 mb-8 border border-[#3c4046]">
          
          {/* Filter Header and Reset */}
          <div className="flex justify-between items-center pb-4 mb-4 border-b border-[#3c4046]">
            <h2 className="text-base font-semibold text-green-500 flex items-center gap-2">
              <ListChecks size={20} /> Contents Filter
            </h2>
            <button
              onClick={handleReset}
              className="text-sm font-medium text-gray-400 hover:text-green-500 transition uppercase flex items-center gap-1"
            >
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          {/* Filter Row 1: Pricing Options */}
          <div className="flex flex-wrap items-center gap-6 mb-6">
            <span className="text-sm font-medium text-gray-300 mr-2">Pricing Option</span>
            
            {[
              { value: PRICING_OPTIONS.PAID, label: 'Paid' },
              { value: PRICING_OPTIONS.FREE, label: 'Free' },
              { value: PRICING_OPTIONS.VIEW_ONLY, label: 'View Only' }
            ].map(option => (
              <label key={option.value} className="flex items-center cursor-pointer group">
                <input
                  type="checkbox"
                  checked={filters.pricing.includes(option.value)}
                  onChange={() => handlePricingChange(option.value)}
                  className="w-4 h-4 text-green-500 bg-[#1E2328] border-gray-600 rounded focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-[#282C31]"
                />
                <span className="ml-2 text-sm text-gray-300 group-hover:text-white">
                  {option.label}
                </span>
              </label>
            ))}
          </div>
          
          {/* Filter Row 2: Price Range Slider (Optional Feature) */}
          {/* The slider is only interactable if PAID is selected, but it remains visible for clarity. */}
          <div className={`pt-4 border-t border-[#3c4046] ${isPaidSelected ? 'pt-4' : 'opacity-40 pointer-events-none'}`}>
            <h3 className="text-sm font-medium text-gray-300 mb-4 flex items-center gap-2">
                <DollarSign size={16} /> Price Range (Paid Items)
            </h3>
            
            <div className="px-1 md:px-3">
                <DualRangeSlider 
                    min={0}
                    max={MAX_PRICE}
                    value={filters.priceRange}
                    onChange={handlePriceRangeChange}
                    disabled={!isPaidSelected}
                />
                <div className="flex justify-between text-xs text-gray-400 mt-2">
                    <span>Min: **${filters.priceRange[0]}**</span>
                    <span>Max: **${filters.priceRange[1]}**</span>
                </div>
            </div>
          </div>
          
          {/* Sorting Dropdown (Optional Feature) */}
          <div className="pt-5 mt-5 border-t border-[#3c4046] flex items-center justify-end">
            <span className="text-sm font-medium text-gray-300 mr-3">Sort By:</span>
            <div className="relative w-48">
              <select
                value={filters.sortBy}
                onChange={handleSortChange}
                className="w-full px-3 py-2 text-sm pr-8 border border-gray-600 rounded-lg appearance-none bg-[#1E2328] text-white focus:outline-none focus:ring-1 focus:ring-green-500 cursor-pointer"
              >
                <option value={SORT_OPTIONS.ITEM_NAME}>Item Name (Default)</option>
                <option value={SORT_OPTIONS.HIGHER_PRICE}>Higher Price</option>
                <option value={SORT_OPTIONS.LOWER_PRICE}>Lower Price</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
            </div>
          </div>
          
        </div>

        {/* Content List Header */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-base font-semibold text-green-500 flex items-center gap-2">
            <Box size={20} /> Contents List ({filteredContent.length} items)
          </h2>
        </div>

        {/* Content Grid */}
        {loading ? (
          <ContentGridSkeleton />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {displayedContent.map((item, index) => (
              <ContentCard
                key={`${item.id}-${index}`}
                item={item}
                ref={index === displayedContent.length - 1 ? lastItemRef : null}
              />
            ))}
          </div>
        )}

        {/* Loading More Indicator */}
        {loadingMore && <ContentGridSkeleton count={ITEMS_PER_PAGE / 3} className="mt-6" />}

        {/* No Results */}
        {!loading && displayedContent.length === 0 && (
          <div className="text-center py-12 text-gray-500 bg-[#282C31] rounded-lg mt-6">
            No items found matching your filters.
          </div>
        )}
        
        {/* End of List Indicator */}
        {!loading && !loadingMore && !hasMore && filteredContent.length > 0 && (
            <div className="text-center py-6 text-gray-500 text-sm">
                You have reached the end of the list.
            </div>
        )}
      </div>
    </div>
  );
}

// --- SUB-COMPONENTS ---

const ContentCard = React.forwardRef(({ item }, ref) => {
  const getPricingLabel = () => {
    switch (item.pricingOption) {
      case PRICING_OPTIONS.FREE:
        return <span className="text-green-400 font-semibold text-sm tracking-wider">FREE</span>;
      case PRICING_OPTIONS.VIEW_ONLY:
        return <span className="text-blue-400 font-semibold text-sm tracking-wider">VIEW ONLY</span>;
      case PRICING_OPTIONS.PAID:
        // Safely access price
        const price = item.price !== undefined ? item.price.toFixed(2) : '0.00';
        return <span className="text-white font-extrabold text-lg">${price}</span>;
      default:
        return null;
    }
  };

  return (
    <div ref={ref} className="bg-[#1E2328] rounded-lg overflow-hidden shadow-xl border border-[#3c4046] hover:border-green-500 transition group cursor-pointer">
      <div className="aspect-square bg-gray-900 overflow-hidden relative">
        <img
          // Placeholder fallback to ensure image is always displayed
          src={item.imagePath}
          alt={item.title}
          onError={(e) => {
            e.target.onerror = null; 
            e.target.src = `https://placehold.co/400x400/3c4046/ffffff?text=Image+Not+Found`;
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-300 opacity-90"
          loading="lazy"
        />
        {/* Pricing Label Overlay (simulating the price shown on the image) */}
        <div className="absolute bottom-0 right-0 p-2 bg-black/50 backdrop-blur-sm rounded-tl-lg">
            {getPricingLabel()}
        </div>
      </div>
      <div className="p-3">
        {/* Safely display title/creator */}
        <h3 className="font-semibold text-gray-200 mb-1 line-clamp-1 text-sm">{item.title || 'Untitled'}</h3>
        <p className="text-xs text-gray-400 line-clamp-1">{item.creator || 'Unknown Creator'}</p>
      </div>
    </div>
  );
});

// Skeleton UI Component
const ContentGridSkeleton = ({ count = ITEMS_PER_PAGE, className = '' }) => (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 ${className}`}>
        {[...Array(count)].map((_, i) => (
            <div key={i} className="bg-[#1E2328] rounded-lg overflow-hidden shadow-xl border border-[#3c4046] animate-pulse">
                <div className="aspect-square bg-[#282C31]" />
                <div className="p-3">
                    <div className="h-4 bg-gray-700 rounded w-3/4 mb-2" />
                    <div className="h-3 bg-gray-700 rounded w-1/2 mb-2" />
                </div>
            </div>
        ))}
    </div>
);
