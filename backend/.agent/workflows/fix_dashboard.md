---
description: Restore Dashboard from Blank Screen
---

# Fix Dashboard Blank Screen

If the dashboard is showing a blank screen, it is likely due to a syntax error or missing import in `frontend/src/pages/Dashboard.jsx`.

1. **Check Imports**: Ensure all used icons are imported from `lucide-react`.
   - `CreditCard`, `Banknote`, `QrCode` are required for the Payments view.
   
2. **Verify Syntax**: Ensure the import statement is valid:
   ```javascript
   import {
       LayoutGrid,
       Settings,
       // ... other icons
       CreditCard,
       Banknote,
       QrCode
   } from 'lucide-react';
   ```

3. **Check Console**: Open the browser developer console (F12) to see specific error messages.

// turbo
4. **Restart Frontend**: functionality
   ```powershell
   # If needed, restart the dev server
   # Ctrl+C to stop, then:
   npm run dev -- --force
   ```
