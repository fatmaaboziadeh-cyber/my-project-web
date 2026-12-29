
/* =====================================
   1. التصنيفات والبحث عن الوجبات
===================================== */

const categoryButtons = document.querySelectorAll(".category-btn");
const mealCards = document.querySelectorAll(".meal-card");
const searchInput = document.getElementById("searchInput");

let selectedCategory = "الكل";

// تصفية الوجبات حسب التصنيف والبحث
function filterMeals() {
    if (!searchInput) return;

    const searchText = searchInput.value.trim().toLowerCase();
    let foundMeals = 0;

    mealCards.forEach(function (card) {
        const nameElement = card.querySelector("h3");
        const descriptionElement = card.querySelector(".meal-info p");
        const categoryElement = card.querySelector(".meal-info span");

        if (!nameElement || !categoryElement) return;

        const mealName = nameElement.textContent.trim().toLowerCase();
        const mealDescription = descriptionElement
            ? descriptionElement.textContent.trim().toLowerCase()
            : "";

        const mealCategory = categoryElement.textContent.trim();

        const categoryMatch =
            selectedCategory === "الكل" ||
            selectedCategory === mealCategory;

        const searchMatch =
            mealName.includes(searchText) ||
            mealDescription.includes(searchText) ||
            mealCategory.toLowerCase().includes(searchText);

        if (categoryMatch && searchMatch) {
            card.style.display = "";
            foundMeals++;
        } else {
            card.style.display = "none";
        }
    });

    // إنشاء رسالة عدم وجود وجبات عند الحاجة
    const mealsGrid = document.querySelector(".meals-grid");
    if (!mealsGrid) return;

    let noMealsMessage = document.getElementById("noMealsMessage");

    if (!noMealsMessage) {
        noMealsMessage = document.createElement("p");
        noMealsMessage.id = "noMealsMessage";
        noMealsMessage.textContent = "لا توجد وجبات مطابقة لبحثك.";
        mealsGrid.appendChild(noMealsMessage);
    }

    noMealsMessage.style.display =
        foundMeals === 0 ? "block" : "none";
}

// تشغيل أزرار التصنيفات
categoryButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        selectedCategory = button.dataset.category || "الكل";

        categoryButtons.forEach(function (btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");
        filterMeals();
    });
});

// البحث الفوري
if (searchInput) {
    searchInput.addEventListener("input", filterMeals);
}


/* =====================================
   2. الوضع الليلي والنهاري
===================================== */

const themeToggle = document.getElementById("themeToggle");

function applyTheme(isDark) {
    document.body.classList.toggle("dark-mode", isDark);

    if (themeToggle) {
        themeToggle.textContent = isDark
            ? "الوضع النهاري"
            : "الوضع الليلي";
    }
}

// قراءة الوضع المحفوظ
let savedTheme = "light";

try {
    savedTheme = localStorage.getItem("theme") || "light";
} catch (error) {
    savedTheme = "light";
}

applyTheme(savedTheme === "dark");

// تبديل الوضع وحفظ الاختيار
if (themeToggle) {
    themeToggle.addEventListener("click", function () {
        const isDark =
            !document.body.classList.contains("dark-mode");

        applyTheme(isDark);

        try {
            localStorage.setItem(
                "theme",
                isDark ? "dark" : "light"
            );
        } catch (error) {
            console.error("تعذر حفظ إعدادات المظهر:", error);
        }
    });
}


/* =====================================
   3. دوال مساعدة للتخزين
===================================== */

// قراءة البيانات من LocalStorage بأمان
function loadData(key, defaultValue) {
    try {
        const savedData = localStorage.getItem(key);

        if (savedData === null) {
            return defaultValue;
        }

        const parsedData = JSON.parse(savedData);

        return parsedData;
    } catch (error) {
        console.error("تعذر قراءة البيانات:", key);
        return defaultValue;
    }
}

// حفظ البيانات بأمان
function saveData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error("تعذر حفظ البيانات:", key);
        alert("تعذر حفظ البيانات في المتصفح. تأكدي من توفر مساحة تخزين.");
        return false;
    }
}

// تنسيق المبالغ المالية
function formatPrice(price) {
    return Number(price).toFixed(2);
}


/* =====================================
   4. سلة الطلبات
===================================== */

// قراءة السلة المحفوظة
let cart = loadData("cart", []);

if (!Array.isArray(cart)) {
    cart = [];
}

// التأكد من صحة بيانات السلة
cart = cart.filter(function (item) {
    return (
        item &&
        typeof item.name === "string" &&
        Number.isFinite(Number(item.price)) &&
        Number.isInteger(Number(item.quantity)) &&
        Number(item.price) >= 0 &&
        Number(item.quantity) > 0
    );
}).map(function (item) {
    return {
        name: item.name,
        price: Number(item.price),
        quantity: Number(item.quantity)
    };
});

const addToCartButtons =
    document.querySelectorAll(".meal-footer button");

const cartItems = document.getElementById("cart-items");
const cartCount = document.getElementById("cart-count");
const subtotalElement = document.getElementById("subtotal");
const taxElement = document.getElementById("tax");
const totalElement = document.getElementById("total");

function saveCart() {
    return saveData("cart", cart);
}

// إضافة وجبة إلى السلة
addToCartButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        const mealCard = button.closest(".meal-card");

        if (!mealCard) return;

        const nameElement = mealCard.querySelector("h3");
        const priceElement =
            mealCard.querySelector(".meal-footer strong");

        if (!nameElement || !priceElement) return;

        const mealName = nameElement.textContent.trim();

        const priceText = priceElement.textContent
            .replace("$", "")
            .trim();

        const mealPrice = parseFloat(priceText);

        if (!mealName || !Number.isFinite(mealPrice)) {
            alert("تعذر قراءة بيانات الوجبة.");
            return;
        }

        const existingItem = cart.find(function (item) {
            return item.name === mealName;
        });

        if (existingItem) {
            existingItem.quantity++;
        } else {
            cart.push({
                name: mealName,
                price: mealPrice,
                quantity: 1
            });
        }

        if (saveCart()) {
            displayCart();
        }
    });
});

// زيادة وتقليل الكميات
if (cartItems) {
    cartItems.addEventListener("click", function (event) {
        const button = event.target.closest("button");

        if (!button) return;

        const itemIndex = Number(button.dataset.index);
        const action = button.dataset.action;

        if (!Number.isInteger(itemIndex)) return;

        const item = cart[itemIndex];

        if (!item) return;

        if (action === "plus") {
            item.quantity++;
        } else if (action === "minus") {
            item.quantity--;

            if (item.quantity <= 0) {
                cart.splice(itemIndex, 1);
            }
        } else {
            return;
        }

        if (saveCart()) {
            displayCart();
        }
    });
}

// حساب إجمالي السلة
function calculateCartTotals() {
    const subtotal = cart.reduce(function (sum, item) {
        return sum + item.price * item.quantity;
    }, 0);

    const roundedSubtotal = Math.round(subtotal * 100) / 100;
    const tax = Math.round(roundedSubtotal * 10) / 100;
    const total = Math.round((roundedSubtotal + tax) * 100) / 100;

    return {
        subtotal: roundedSubtotal,
        tax: tax,
        total: total
    };
}

// عرض السلة
function displayCart() {
    if (
        !cartItems ||
        !cartCount ||
        !subtotalElement ||
        !taxElement ||
        !totalElement
    ) {
        return;
    }

    cartItems.innerHTML = "";

    let totalQuantity = 0;

    cart.forEach(function (item, index) {
        totalQuantity += item.quantity;

        const itemElement = document.createElement("div");
        itemElement.className = "cart-item";

        const infoElement = document.createElement("div");
        infoElement.className = "cart-item-info";

        const nameElement = document.createElement("strong");
        nameElement.textContent = item.name;

        const priceElement = document.createElement("p");
        priceElement.textContent =
            "$" + formatPrice(item.price) + " × " + item.quantity;

        infoElement.appendChild(nameElement);
        infoElement.appendChild(priceElement);

        const controlsElement = document.createElement("div");
        controlsElement.className = "quantity-controls";

        const plusButton = document.createElement("button");
        plusButton.type = "button";
        plusButton.textContent = "+";
        plusButton.dataset.action = "plus";
        plusButton.dataset.index = index;
        plusButton.setAttribute("aria-label", "زيادة الكمية");

        const quantityElement = document.createElement("span");
        quantityElement.textContent = item.quantity;

        const minusButton = document.createElement("button");
        minusButton.type = "button";
        minusButton.textContent = "−";
        minusButton.dataset.action = "minus";
        minusButton.dataset.index = index;
        minusButton.setAttribute("aria-label", "تقليل الكمية");

        controlsElement.appendChild(plusButton);
        controlsElement.appendChild(quantityElement);
        controlsElement.appendChild(minusButton);

        itemElement.appendChild(infoElement);
        itemElement.appendChild(controlsElement);

        cartItems.appendChild(itemElement);
    });

    const totals = calculateCartTotals();

    cartCount.textContent = "(" + totalQuantity + ")";
    subtotalElement.textContent =
        formatPrice(totals.subtotal) + "$";

    taxElement.textContent =
        formatPrice(totals.tax) + "$";

    totalElement.textContent =
        formatPrice(totals.total) + "$";

    if (cart.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-cart";
        emptyMessage.textContent = "السلة فارغة حالياً";

        cartItems.appendChild(emptyMessage);
    }
}


/* =====================================
   5. تأكيد الطلب وحفظه
===================================== */

// قراءة الطلبات السابقة
let orders = loadData("orders", []);

if (!Array.isArray(orders)) {
    orders = [];
}

function saveOrders() {
    return saveData("orders", orders);
}

const checkoutBtn = document.getElementById("checkoutBtn");

if (checkoutBtn) {
    checkoutBtn.addEventListener("click", function () {

        if (cart.length === 0) {
            alert("السلة فارغة! يرجى اختيار وجبة أولاً.");
            return;
        }

        const customerName = prompt("يرجى إدخال اسم العميل:");

        if (
            customerName === null ||
            customerName.trim() === ""
        ) {
            alert("يرجى إدخال اسم العميل لتأكيد الطلب.");
            return;
        }

        const totals = calculateCartTotals();

        // إنشاء رقم طلب فريد
        const orderNumber =
            "ORD-" + Date.now();

        // إنشاء الطلب
        const newOrder = {
            id: orderNumber,
            customer: customerName.trim(),

            items: cart.map(function (item) {
                return {
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity
                };
            }),

            subtotal: totals.subtotal,
            tax: totals.tax,
            total: totals.total,

            status: "قيد التحضير",
            date: new Date().toLocaleString("ar")
        };

        // حفظ الطلب
        orders.push(newOrder);

        if (!saveOrders()) {
            orders.pop();
            return;
        }

        // تفريغ السلة بعد نجاح الحفظ
        const previousCart = cart;
        cart = [];

        if (!saveCart()) {
            cart = previousCart;
            return;
        }

        displayCart();

        alert(
            "تم تأكيد طلبك وحفظه بنجاح!\n" +
            "رقم الطلب: " + orderNumber +
            "\nشكراً لاختيارك مطعم المذاق الأصيل."
        );
    });
}


/* =====================================
   6. حجوزات الطاولات
===================================== */

// قراءة الحجوزات السابقة
let reservations = loadData("reservations", []);

if (!Array.isArray(reservations)) {
    reservations = [];
}

function saveReservations() {
    return saveData("reservations", reservations);
}

const reservationForm =
    document.getElementById("reservationForm");

const reservationMessage =
    document.getElementById("reservationMessage");

const bookingDateInput =
    document.getElementById("bookingDate");

// منع اختيار تاريخ سابق لليوم
function getTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return year + "-" + month + "-" + day;
}

if (bookingDateInput) {
    bookingDateInput.min = getTodayDate();
}

// تنفيذ الحجز
if (reservationForm) {
    reservationForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const customerName =
            document.getElementById("fullname").value.trim();

        const guests =
            document.getElementById("guests").value;

        const bookingDate =
            document.getElementById("bookingDate").value;

        if (!customerName || !guests || !bookingDate) {
            reservationMessage.textContent =
                "يرجى تعبئة جميع البيانات.";

            return;
        }

        // التأكد من أن الموعد ليس في الماضي
        if (bookingDate < getTodayDate()) {
            reservationMessage.textContent =
                "لا يمكن اختيار تاريخ سابق لليوم.";

            return;
        }

        const newReservation = {
            id: "RES-" + Date.now(),
            customer: customerName,
            guests: guests,
            date: bookingDate,
            status: "مؤكد"
        };

        reservations.push(newReservation);

        if (!saveReservations()) {
            reservations.pop();
            return;
        }

        reservationMessage.textContent =
            "تم استلام طلب الحجز بنجاح يا " +
            customerName +
            "، عدد الأشخاص: " +
            guests;

        reservationForm.reset();

        // إعادة ضبط أقل تاريخ مسموح
        bookingDateInput.min = getTodayDate();
    });
}


/* =====================================
   7. مزامنة البيانات بين صفحات الموقع
===================================== */

// تحديث البيانات عند تغييرها من صفحة أخرى
window.addEventListener("storage", function (event) {

    if (event.key === "cart") {
        cart = loadData("cart", []);
        displayCart();
    }

    if (event.key === "theme") {
        const theme = loadData("theme", "light");
        applyTheme(theme === "dark");
    }

    if (event.key === "orders") {
        orders = loadData("orders", []);
    }

    if (event.key === "reservations") {
        reservations = loadData("reservations", []);
    }
});


/* =====================================
   8. تشغيل الوظائف عند فتح الصفحة
===================================== */

filterMeals();
displayCart();
