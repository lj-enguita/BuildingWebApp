document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("customer-search");
    const customerTableBody = document.querySelector("#customers-table tbody");
    const ordersTableBody = document.querySelector("#orders-table tbody");
    const detailsTableBody = document.querySelector("#line-items-table tbody");

    const selectedCustomerLabel = document.querySelector("#customer-selection strong");
    const selectedOrderLabel = document.querySelector("#selected-order-status strong");
    const resetButton = document.getElementById("reset-selection-btn");
    const orderTotalDisplay = document.querySelector("#order-total strong");
    const orderDetailsIntro = document.getElementById("order-details-intro");

    let selectedCustomerId = null;
    let selectedOrderId = null;

    // Format a number into GBP so it looks like a money value.
    function formatCurrency(amount) {
        return new Intl.NumberFormat("en-GB", {
            style: "currency",
            currency: "GBP"
        }).format(amount);
    }

    // Convert the .NET date string into a readable human date.
    function formatDate(dateValue) {
        const match = dateValue.match(/(\d{13})/);
        if (!match) return dateValue;

        const timestamp = Number(match[1]);
        return new Date(timestamp).toLocaleDateString("en-GB");
    }

    // Work out the total for one line item using price, quantity, and discount.
    function calculateLineTotal(item) {
        return item.UnitPrice * item.Quantity * (1 - item.Discount);
    }

    // Update the customer label to show the currently selected company.
    function updateSelectedCustomerLabel() {
        const customer = SAMPLE_CUSTOMERS.find((item) => item.CustomerID === selectedCustomerId);
        selectedCustomerLabel.textContent = `Selected customer: ${customer ? customer.CompanyName : "none"}`;
    }

    // Update the order label to show the currently selected order number.
    function updateSelectedOrderLabel() {
        const order = SAMPLE_ORDERS.find((item) => item.OrderID === selectedOrderId);
        selectedOrderLabel.textContent = `Selected order: ${order ? order.OrderID : "none"}`;
    }

    // Show the starting prompts when no customer or order has been chosen yet.
    function showCustomerPrompt() {
        ordersTableBody.innerHTML = `<tr><td colspan="3">Select a customer</td></tr>`;
        detailsTableBody.innerHTML = `<tr><td colspan="4">Select an order</td></tr>`;
        orderTotalDisplay.textContent = "Order total: £0.00";
        orderDetailsIntro.textContent = "Select an order to see line items.";
    }

    // Build the customer table rows from the sample customer data.
    function renderCustomers(customers = SAMPLE_CUSTOMERS) {
        console.log("renderCustomers called with:", customers);

        if (customers.length === 0) {
            customerTableBody.innerHTML = `<tr><td colspan="3">No customers found.</td></tr>`;
            console.log("No customers found after filtering.");
            return;
        }

        customerTableBody.innerHTML = customers.map((customer) => `
            <tr data-customer-id="${customer.CustomerID}">
                <td>${customer.CustomerID}</td>
                <td>${customer.CompanyName}</td>
                <td>${customer.Country}</td>
            </tr>
        `).join("");

        console.log("Rendered customers into table.");
        updateSelectedCustomerLabel();
    }

    // Filter the orders by the selected customer and show only their orders.
    function renderOrdersForCustomer(customerId) {
        const customerOrders = SAMPLE_ORDERS.filter((order) => order.CustomerID === customerId);
        console.log(`Orders for customer ${customerId}:`, customerOrders);

        if (customerOrders.length === 0) {
            ordersTableBody.innerHTML = `<tr><td colspan="3">No orders for this customer.</td></tr>`;
            detailsTableBody.innerHTML = `<tr><td colspan="4">Select an order</td></tr>`;
            orderTotalDisplay.textContent = "Order total: £0.00";
            orderDetailsIntro.textContent = "No order selected.";
            selectedOrderId = null;
            updateSelectedOrderLabel();
            console.log("No orders found for this customer.");
            return;
        }

        ordersTableBody.innerHTML = customerOrders.map((order) => {
            const orderTotal = SAMPLE_ORDER_DETAILS
                .filter((item) => item.OrderID === order.OrderID)
                .reduce((sum, item) => sum + calculateLineTotal(item), 0);

            return `
                <tr data-order-id="${order.OrderID}">
                    <td>${order.OrderID}</td>
                    <td>${formatDate(order.OrderDate)}</td>
                    <td>${formatCurrency(orderTotal)}</td>
                </tr>
            `;
        }).join("");

        console.log("Rendered orders for selected customer.");
        detailsTableBody.innerHTML = `<tr><td colspan="4">Select an order</td></tr>`;
        orderTotalDisplay.textContent = "Order total: £0.00";
        orderDetailsIntro.textContent = "Select an order to see line items.";
    }

    // Filter the order detail items by the selected order and calculate the total.
    function renderOrderDetails(orderId) {
        const items = SAMPLE_ORDER_DETAILS.filter((item) => item.OrderID === orderId);
        console.log(`Order details for order ${orderId}:`, items);

        if (items.length === 0) {
            detailsTableBody.innerHTML = `<tr><td colspan="4">No order details available.</td></tr>`;
            orderTotalDisplay.textContent = "Order total: £0.00";
            orderDetailsIntro.textContent = `No details for order ${orderId}.`;
            console.log("No order details found.");
            return;
        }

        const total = items.reduce((sum, item) => sum + calculateLineTotal(item), 0);
        console.log("Order total calculation:", total);

        detailsTableBody.innerHTML = items.map((item) => `
            <tr>
                <td>${item.ProductName}</td>
                <td>${item.Quantity}</td>
                <td>${formatCurrency(item.UnitPrice)}</td>
                <td>${formatCurrency(calculateLineTotal(item))}</td>
            </tr>
        `).join("");

        orderTotalDisplay.textContent = `Order total: ${formatCurrency(total)}`;
        orderDetailsIntro.textContent = `Showing details for order ${orderId}.`;
    }

    // Reset the dashboard to its starting state when the page loads or reset is clicked.
    function initialise() {
        console.log("Initialising dashboard...");
        searchInput.value = "";
        selectedCustomerId = null;
        selectedOrderId = null;
        renderCustomers();
        showCustomerPrompt();
        selectedCustomerLabel.textContent = "Selected customer: none";
        selectedOrderLabel.textContent = "Selected order: none";
    }

    searchInput.addEventListener("input", (event) => {
        const query = event.target.value.trim().toLowerCase();
        console.log("Search query:", query);

        const filteredCustomers = SAMPLE_CUSTOMERS.filter((customer) => {
            const idMatch = customer.CustomerID.toLowerCase().includes(query);
            const companyMatch = customer.CompanyName.toLowerCase().includes(query);
            const country = customer.Country.toLowerCase();
            const countryMatch = country.includes(query);

            const shortCountryName = country
                .replace(/\s+/g, "")
                .replace(/\./g, "")
                .replace("unitedkingdom", "uk")
                .replace("unitedstates", "us")
                .replace("germany", "de")
                .replace("france", "fr")
                .replace("mexico", "mx")
                .replace("canada", "ca");

            const abbreviationMatch = shortCountryName.includes(query);

            return idMatch || companyMatch || countryMatch || abbreviationMatch;
        });

        console.log("Filtered customers:", filteredCustomers);
        selectedCustomerId = null;
        selectedOrderId = null;
        renderCustomers(filteredCustomers);
        showCustomerPrompt();
        selectedCustomerLabel.textContent = "Selected customer: none";
        selectedOrderLabel.textContent = "Selected order: none";
    });

    customerTableBody.addEventListener("click", (event) => {
        const row = event.target.closest("tr[data-customer-id]");
        if (!row) return;

        selectedCustomerId = row.dataset.customerId;
        selectedOrderId = null;
        console.log("Customer selected:", selectedCustomerId);
        updateSelectedCustomerLabel();
        updateSelectedOrderLabel();
        renderOrdersForCustomer(selectedCustomerId);
    });

    ordersTableBody.addEventListener("click", (event) => {
        const row = event.target.closest("tr[data-order-id]");
        if (!row) return;

        selectedOrderId = Number(row.dataset.orderId);
        console.log("Order selected:", selectedOrderId);
        updateSelectedOrderLabel();
        renderOrderDetails(selectedOrderId);
    });

    resetButton.addEventListener("click", () => {
        console.log("Reset button clicked.");
        initialise();
    });

    initialise();
});