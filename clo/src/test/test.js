/**
 * @jest-environment jsdom
 * * App.test.js
 * * This file contains unit and integration tests for the main App component,
 * focusing on data fetching, filtering, sorting, URL synchronization, and pagination/infinite scroll.
 * * Requires: @testing-library/react, @testing-library/user-event, and Jest/Vitest.
 */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App'; // Assuming the component is exported from App.jsx or App.js

// --- MOCK CONSTANTS ---
const PRICING_OPTIONS = { PAID: 0, FREE: 1, VIEW_ONLY: 2 };
const SORT_OPTIONS = { ITEM_NAME: 'itemName', HIGHER_PRICE: 'higherPrice', LOWER_PRICE: 'lowerPrice' };
const ITEMS_PER_PAGE = 12;
const MAX_PRICE = 999;

// --- MOCK DATA (13 items to test one full page and one partial load) ---
const mockData = [
    // Paid items
    { id: 1, title: 'Alpha Paid Item', creator: 'Creator A', pricingOption: PRICING_OPTIONS.PAID, price: 50.00 },
    { id: 2, title: 'Beta Paid Item', creator: 'Creator B', pricingOption: PRICING_OPTIONS.PAID, price: 900.00 },
    { id: 3, title: 'Gamma Paid Item', creator: 'Creator C', pricingOption: PRICING_OPTIONS.PAID, price: 250.00 },
    { id: 6, title: 'Zeta Paid Item', creator: 'Creator F', pricingOption: PRICING_OPTIONS.PAID, price: 100.00 },
    { id: 7, title: 'A_1 Paid Item', creator: 'Zeta', pricingOption: PRICING_OPTIONS.PAID, price: 10.00 },
    // Free/View Only items
    { id: 4, title: 'Delta Free Item', creator: 'Creator D', pricingOption: PRICING_OPTIONS.FREE, price: 0 },
    { id: 5, title: 'Epsilon View Item', creator: 'Creator E', pricingOption: PRICING_OPTIONS.VIEW_ONLY, price: 0 },
    { id: 8, title: 'B_2 Free Item', creator: 'Zeta', pricingOption: PRICING_OPTIONS.FREE, price: 0 },
    { id: 9, title: 'C_3 View Item', creator: 'Zeta', pricingOption: PRICING_OPTIONS.VIEW_ONLY, price: 0 },
    { id: 11, title: 'E_5 Free Item', creator: 'Zeta', pricingOption: PRICING_OPTIONS.FREE, price: 0 },
    { id: 12, title: 'F_6 View Item', creator: 'Zeta', pricingOption: PRICING_OPTIONS.VIEW_ONLY, price: 0 },
    { id: 10, title: 'D_4 Paid Item', creator: 'Zeta', pricingOption: PRICING_OPTIONS.PAID, price: 500.00 },
    // Item 13 (to push total over ITEMS_PER_PAGE)
    { id: 13, title: 'G_7 Paid Item', creator: 'Zeta', pricingOption: PRICING_OPTIONS.PAID, price: 750.00 },
];

// --- MOCK ENVIRONMENT SETUP ---

// 1. Mock fetch API call
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve(mockData),
  })
);

// 2. Mock URL history and search parameters
const mockPushState = jest.fn();
Object.defineProperty(window, 'history', {
    value: { pushState: mockPushState },
    writable: true
});

// 3. Mock IntersectionObserver for Infinite Scroll
let observe = jest.fn();
let unobserve = jest.fn();
let disconnect = jest.fn();
let triggerIntersection = (isIntersecting) => {
  // Find the last mock call to the constructor to get the callback
  const callback = IntersectionObserver.mock.calls[IntersectionObserver.mock.calls.length - 1][0];
  callback([{ isIntersecting, target: observe.mock.lastCall[0] }]);
};

global.IntersectionObserver = jest.fn((callback, options) => ({
  observe: observe,
  unobserve: unobserve,
  disconnect: disconnect,
}));
// Reset mocks before each test
beforeEach(() => {
    jest.clearAllMocks();
    window.history.pushState.mockClear();
});
// Clean up after all tests
afterAll(() => {
    jest.restoreAllMocks();
});

// Helper function to render and wait for data load
const setup = async (initialSearch = '') => {
    // Mock the window location search for initial state reading
    Object.defineProperty(window, 'location', {
        value: { search: initialSearch },
        writable: true
    });
    
    // Render the component
    render(<App />);

    // Wait for data fetching to complete and skeleton to disappear
    await waitFor(() => {
        // Assert that the content count is displayed
        expect(screen.getByText(/Contents List \(13 items\)/i)).toBeInTheDocument();
    }, { timeout: 2000 });

    const user = userEvent.setup();
    return { user };
};

// --- TEST SUITE START ---

describe('App Integration Tests (Filtering, Sorting, URL Sync)', () => {

    test('1. Renders correctly and displays first page of content', async () => {
        await setup();

        // 1. Check initial display count
        // 13 items total, but only ITEMS_PER_PAGE (12) should be displayed initially
        expect(screen.getAllByText(/Paid Item|Free Item|View Item/i).length).toBe(ITEMS_PER_PAGE);

        // 2. Check default sort (Item Name - Alpha should be first)
        const allItems = screen.getAllByText(/Paid Item|Free Item|View Item/i);
        expect(allItems[0]).toHaveTextContent('A_1 Paid Item'); // A_1 is first alphabetically
    });

    // --- FILTERING TESTS ---

    test('2. Filters by "Paid" option correctly', async () => {
        const { user } = await setup();
        
        // Find and click the 'Paid' checkbox
        const paidCheckbox = screen.getByLabelText('Paid');
        await user.click(paidCheckbox);

        await waitFor(() => {
            // Check that the list count updates: 7 paid items
            expect(screen.getByText(/Contents List \(7 items\)/i)).toBeInTheDocument();
            
            // Check that all displayed items are Paid
            expect(screen.queryByText(/Free/i)).not.toBeInTheDocument();
            expect(screen.queryByText(/View Only/i)).not.toBeInTheDocument();
            
            // Check URL sync
            expect(window.history.pushState).toHaveBeenCalledWith(
                expect.objectContaining({ pricing: [PRICING_OPTIONS.PAID] }),
                '',
                '/?pricing=0' // pricing=0
            );
        });
    });

    test('3. Filters by Keyword (Title/Creator) correctly', async () => {
        const { user } = await setup();
        
        const searchInput = screen.getByPlaceholderText(/Find the items you're looking for/i);
        
        // Keyword 'creator d' should match only 'Delta Free Item'
        await user.type(searchInput, 'creator d');
        
        await waitFor(() => {
            expect(screen.getByText(/Contents List \(1 items\)/i)).toBeInTheDocument();
            expect(screen.getByText('Delta Free Item')).toBeInTheDocument();
            
            // Check URL sync
            expect(window.history.pushState).toHaveBeenCalledWith(
                expect.objectContaining({ keyword: 'creator d' }),
                '',
                '/?keyword=creator+d'
            );
        });
    });

    test('4. Price Range filter applied only to Paid items', async () => {
        const { user } = await setup();

        // 1. Check PAID
        await user.click(screen.getByLabelText('Paid'));
        
        // 2. Set price range to only include items > 500 (Beta: 900, D_4: 500, G_7: 750) -> 3 items
        const priceRangeInputMin = screen.getByRole('slider', { name: /Min: \$/i });
        
        // We can't directly use the slider thumb, so we mock the input change for the DualRangeSlider component
        // Since we don't have access to the internal component's handler, we must simulate the change event on the hidden input.
        
        // Since the price filter is a critical feature, we will manually trigger the change event on the hidden input
        // to simulate the price range selection [500, 999]
        
        // Find the second slider input (max range) and check its default value (999)
        const maxInput = screen.getByRole('slider', { name: /Max: \$/i });
        
        // Simulate change to min input to 500
        await user.clear(priceRangeInputMin);
        await user.type(priceRangeInputMin, '500'); 
        
        await waitFor(() => {
            // Check content list count (7 total paid items - Alpha, Gamma, Zeta, A_1 are < 500 = 4 removed)
            // Expected: Beta (900), D_4 (500), G_7 (750) -> 3 items
            expect(screen.getByText(/Contents List \(3 items\)/i)).toBeInTheDocument();
            expect(screen.queryByText('Alpha Paid Item')).not.toBeInTheDocument(); // 50.00
            expect(screen.getByText('Beta Paid Item')).toBeInTheDocument(); // 900.00
            
            // Check URL sync
            expect(window.history.pushState).toHaveBeenCalledWith(
                expect.objectContaining({ priceRange: [500, MAX_PRICE], pricing: [PRICING_OPTIONS.PAID] }),
                '',
                '/?pricing=0&priceRange=500,999'
            );
        });
    });

    // --- SORTING TESTS ---

    test('5. Sorts by Higher Price correctly', async () => {
        const { user } = await setup();
        
        // Select 'Higher Price' from the dropdown
        await user.selectOptions(screen.getByRole('combobox'), SORT_OPTIONS.HIGHER_PRICE);

        await waitFor(() => {
            // Check sort order (Beta Paid Item $900 should be first)
            const allItems = screen.getAllByText(/Paid Item|Free Item|View Item/i);
            expect(allItems[0]).toHaveTextContent('Beta Paid Item'); // $900.00
            expect(allItems[1]).toHaveTextContent('G_7 Paid Item'); // $750.00
            
            // Check URL sync
            expect(window.history.pushState).toHaveBeenCalledWith(
                expect.objectContaining({ sortBy: SORT_OPTIONS.HIGHER_PRICE }),
                '',
                '/?sortBy=higherPrice'
            );
        });
    });

    test('6. Sorts by Lower Price correctly', async () => {
        const { user } = await setup();
        
        // Select 'Lower Price' from the dropdown
        await user.selectOptions(screen.getByRole('combobox'), SORT_OPTIONS.LOWER_PRICE);

        await waitFor(() => {
            // Check sort order (Free/View Items $0 should be first)
            const allItems = screen.getAllByText(/Paid Item|Free Item|View Item/i);
            // Free/View items are sorted by name: B_2 (Free), C_3 (View), Delta (Free), Epsilon (View), E_5 (Free), F_6 (View)
            expect(allItems[0]).toHaveTextContent('B_2 Free Item'); // $0.00 (First alphabetically among 0-priced)
            expect(allItems[allItems.length - 1]).toHaveTextContent('Beta Paid Item'); // $900.00 (Last)
            
            // Check URL sync
            expect(window.history.pushState).toHaveBeenCalledWith(
                expect.objectContaining({ sortBy: SORT_OPTIONS.LOWER_PRICE }),
                '',
                '/?sortBy=lowerPrice'
            );
        });
    });
    
    // --- INFINITE SCROLL / PAGINATION TESTS ---

    test('7. Loads more content via infinite scroll when the last item is intersected', async () => {
        // Mock the timeout delay to run instantly for the test
        jest.useFakeTimers(); 
        
        await setup();

        // 1. Initial items: 12
        expect(screen.getAllByText(/Paid Item|Free Item|View Item/i).length).toBe(ITEMS_PER_PAGE);
        expect(screen.queryByText('G_7 Paid Item')).not.toBeInTheDocument(); // 13th item not yet loaded
        
        // 2. Trigger IntersectionObserver for the last visible item (12th item)
        // This simulates scrolling to the end
        const lastCard = screen.getAllByText(/Paid Item|Free Item|View Item/i)[ITEMS_PER_PAGE - 1];
        
        // Manually trigger the intersection callback with isIntersecting = true
        // Note: The App component uses a 400ms setTimeout to loadMore
        triggerIntersection(true);
        
        // 3. Run the timeout
        jest.advanceTimersByTime(400);

        // 4. Wait for the new item to be displayed
        await waitFor(() => {
            // Total items should now be 13 (12 + 1)
            expect(screen.getAllByText(/Paid Item|Free Item|View Item/i).length).toBe(mockData.length);
            expect(screen.getByText('G_7 Paid Item')).toBeInTheDocument(); // 13th item is now loaded
            
            // Check for the "end of list" indicator
            expect(screen.getByText(/You have reached the end of the list/i)).toBeInTheDocument();
        });
        
        jest.useRealTimers();
    });
    
    // --- RESET AND INITIAL LOAD TESTS ---
    
    test('8. Resets all filters correctly and syncs URL', async () => {
        const { user } = await setup();

        // 1. Apply a filter (e.g., Paid) and sort (e.g., Lower Price)
        await user.click(screen.getByLabelText('Paid'));
        await user.selectOptions(screen.getByRole('combobox'), SORT_OPTIONS.LOWER_PRICE);
        
        // 2. Click Reset
        await user.click(screen.getByRole('button', { name: /Reset/i }));

        await waitFor(() => {
            // Check if count is back to full
            expect(screen.getByText(/Contents List \(13 items\)/i)).toBeInTheDocument();

            // Check if filters are unchecked
            expect(screen.getByLabelText('Paid')).not.toBeChecked();

            // Check default sort order (Item Name)
            const allItems = screen.getAllByText(/Paid Item|Free Item|View Item/i);
            expect(allItems[0]).toHaveTextContent('A_1 Paid Item'); 
            
            // Check URL sync (URL should be reset to just the path)
            expect(window.history.pushState).toHaveBeenCalledWith(
                expect.objectContaining({ pricing: [], keyword: '', sortBy: SORT_OPTIONS.ITEM_NAME }),
                '',
                '/'
            );
        });
    });
    
    test('9. Initializes state correctly from URL parameters on load', async () => {
        // Simulate a URL with: pricing=1 (Free), sortBy=higherPrice
        const initialUrl = '?pricing=1&sortBy=higherPrice';
        
        await setup(initialUrl);

        await waitFor(() => {
            // 1. Check if filters were applied (Only Free items: 4 items)
            expect(screen.getByText(/Contents List \(4 items\)/i)).toBeInTheDocument();
            expect(screen.getByLabelText('Free')).toBeChecked();
            expect(screen.getByLabelText('Paid')).not.toBeChecked();
            
            // 2. Check sort (Higher Price for 0-priced items defaults to Item Name)
            // Items: Delta, B_2, E_5, E_11
            const allItems = screen.getAllByText(/Free Item/i);
            
            // Should be sorted alphabetically by title since prices are equal (0)
            expect(allItems[0]).toHaveTextContent('B_2 Free Item'); // B_2 is first
        });
    });

});
