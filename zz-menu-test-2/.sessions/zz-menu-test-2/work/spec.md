# zz-menu-test-2 — Menu page

## Requested outcome
The counter team and walk-in customers open one Menu page in the zz-menu-test-2 app to see the coffee shop's drinks and put a round together. They pick a category tab, read each drink's name, its price and a short description, set a quantity and press Add. A bar fixed at the bottom of the page shows how many items are in the cart and the running total. Every drink is sample data held inside the page: the page reads no object and writes no object, and nothing is published or deleted.

## Touches
- app · zz-menu-test-2 · new
- page · Menu · new

## Contract
- app look · zz-menu-test-2: espresso and crema, the shop's own warm bean browns · light because the menu is read at a bright counter or on a phone in daylight · use daily because the counter team opens it every shift · primary #6B4226 / #8A5A38 / #4A2C18 · page #FAF7F2 · surface #FFFFFF / #F3EEE7 · text #2B1D14 / #6B5A4C · borders #E0D8CD / #EDE7DE · status #2F6B4F / #8A5510 / #9C3131 · font Manrope (warm, plain, exact) · type 12 / 14 / 18 / 30 · weights 400 / 600 · radius 4px / 8px / 12px · compact · gaps 8 inside / 24 between · groups open sections on the page colour, drinks as ruled rows under each category · depth flat, borders only · icons one line set, 1.5px stroke, 16 and 20px · bold the cart bar at the bottom, the one dark band on the page · motion none because it is a daily counter tool · brand none named · not white cards with a blue button on each because that fits any admin app · leads the category tabs and the drinks list; the cart bar steps forward only once an item is added
- job · Menu: for the counter team and walk-in customers, at the till or on a phone, many times a shift · answers what drinks are there and what this round costs?; what is already in the cart? · main action add a drink to the cart · states loading, nothing in this category, could not load · signals cart count: one or more items makes the cart bar the page's strongest band
- design · Menu:
  - lead · Category tabs and drinks: one row of tabs, Hot Coffee, Iced Coffee and Tea and Other, above the drinks list of the chosen tab, each drink a ruled row with its name, its price and a short description, a quantity stepper and an Add button · serves what drinks are there and the main action
  - support · Cart bar: fixed at the bottom of the page, the number of items in the cart and the total, moving as drinks are added · serves what this round costs and what is already in the cart
  - quiet · Nothing and failure: "No drinks in this category yet." inside the list when the chosen tab holds no drink, and "Couldn't load the menu." with a Retry control when the sample menu cannot be shown · serves the states
- app · create · zz-menu-test-2: a no-code app named zz-menu-test-2, PRIVATE, with its own look, Menu as its only page and its default page
- page · create · Menu: /menu, one page in zz-menu-test-2 holding the whole menu and the cart, with no data source outside the page

## Business rules
- Every drink and every category is sample data held inside the page; the page reads no object and writes no object.
- Prices are shown in AED with two decimals.
- The quantity stepper starts at 1 and never goes below 1 or above 99.
- Add puts the chosen quantity of that drink into the cart; pressing Add again for the same drink adds to that drink's quantity.
- The cart bar shows the total number of items and the total price of the cart, and reads 0 items and AED 0.00 while the cart is empty.
- Switching a category tab keeps the cart as it is.
- Nothing is published and nothing is deleted.

## Ready when
- The app zz-menu-test-2 exists on the tenant as a no-code app with a Menu page.
- Opening the Menu page shows category tabs that switch which drinks are listed.
- Each drink row shows the drink's name, its price and a short description.
- Each drink row has a quantity stepper and an Add button.
- Pressing Add adds that quantity to the cart, and the bar at the bottom of the page shows the item count and the total.
- No object, no automation and no publish exists for this work, and nothing was deleted.

## Assumptions
- Check this: prices are in AED with two decimals, taken from the shop being in Dubai, not from a read of existing data.
- Check this: the sample menu is a small, clearly fictional set of about 12 drinks across the three categories, because the request names no drinks.
- Check this: the Menu page is the app's only page and its default page; the platform default of a separate /home page is not built, because the request asks for one Menu page.
- Check this: the app is PRIVATE, the platform default for a new app, because the request does not say anyone may open it without signing in.
- Check this: nothing is published; the app stays a draft and is looked at in the builder preview.
