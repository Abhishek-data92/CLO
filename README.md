CLO-SET CONNECT Store Content Filter & List
This project implements the content listing and filtering functionality for a store page, based on the requirements outlined in the Front-end Developer Assessment. It leverages modern React hooks and browser APIs to deliver a responsive, feature-rich user interface.
🚀 Live Demo
You can run this project locally by following the steps in the Setup section below.
✨ Features Implemented
The application provides a robust content list experience with real-time filtering and sorting, while maintaining URL synchronization for shareability.
Filtering and Search
Pricing Filter: Users can filter content by Paid (0), Free (1), and View Only (2) options.
Keyword Search: Search functionality filters content by matching keywords found in the item's Title or Creator name (case-insensitive).
Price Range Slider (Paid-Only):
A dual-thumb range slider is implemented with a range of $0 to $999.
This filter is only active when the "Paid" pricing option is selected, aligning with the requirement to filter paid items by price.
Sorting
Content can be sorted using a dropdown menu based on the following criteria:
Item Name (Default): Alphabetical sorting by title.
Higher Price: Sorts by the highest price first (paid items only).
Lower Price: Sorts by the lowest price first (paid items only).
Data and State Management
API Integration: Fetches content data from the required endpoint: https://closet-recruiting-api.azurewebsites.net/api/data.
Client-Side Filtering: All filtering, sorting, and pagination logic is performed on the client-side using JavaScript.
State Management: Core logic is handled using React built-in hooks (useState, useMemo, useCallback), fulfilling the state management requirement without an external library like Redux or Zustand.
UX and Performance
Infinite Scroll / Pagination: Content is loaded in batches of 12 items (ITEMS_PER_PAGE) using an IntersectionObserver to trigger the loading of the next page when the user scrolls near the end of the current list.
URL Synchronization: All active filters (pricing, keyword, sortBy, priceRange) are immediately reflected in the URL query parameters (window.history.pushState), making the filtered view shareable.
Initial State Loading: The application reads filters from the URL query parameters on initial load to restore the shared state.
Skeleton UI: A skeleton loading state is displayed while the initial data fetch is in progress and during pagination.
🛠️ Technology Stack
Framework: React.js
Styling: Tailwind CSS for rapid, utility-first styling and responsive design.
Testing: Jest and React Testing Library (@testing-library/react, @testing-library/user-event) for unit and integration testing of components, logic, and user interactions.
📦 Setup and Installation
To run this project locally, follow these steps:
Clone the Repository:
git clone [YOUR_GITHUB_REPO_URL]
cd [PROJECT_FOLDER]


Install Dependencies:
npm install
# or
yarn install


Run the Application:
npm start
# or
yarn start

The application will typically be accessible at http://localhost:3000.
🧪 Running Tests
Unit and integration tests are provided in App.test.js to ensure the filtering, sorting, pagination, and URL synchronization logic functions correctly.
To execute the test suite:
npm test
# or
yarn test


📝 Test File Summary
The App.test.js file includes tests covering the following scenarios:
Initial rendering and default item count.
Filtering by individual and combined Pricing Options.
Filtering by Keyword (Title and Creator match).
Correct application of the Price Range filter when "Paid" is active.
Sorting by Higher Price, Lower Price, and Item Name.
Verification of URL Query Parameter synchronization after every filter or sort change.
Successful trigger and loading of content via IntersectionObserver (infinite scroll).
Correct state initialization from URL parameters on load.
