
(function () {
  "use strict";

  // =====================================
  // 1. مفاتيح التخزين والبيانات الافتراضية
  // =====================================

  const STORAGE_KEYS = {
    meals: "meals",
    orders: "orders",
    reservations: "reservations",
    theme: "theme"
  };

  const DEFAULT_MEALS = [
    { id: 1, name: "مشويات مشكلة ملكية", category: "مشويات", price: 18.50 },
    { id: 2, name: "دبل تشيز برجر كلاسيك", category: "برجر", price: 11.00 },
    { id: 3, name: "شاورما عربي إكسترا", category: "مشويات", price: 8.50 },
    { id: 4, name: "كنافة نابلسية ساخنة", category: "حلويات", price: 6.00 }
  ];

  const DEFAULT_ORDERS = [
    { id: "ORD-01", customer: "أحمد خالد", details: "2× مشويات مشكلة", total: 37.00, status: "قيد التحضير" },
    { id: "ORD-02", customer: "سارة محمود", details: "1× دبل تشيز برجر", total: 11.00, status: "تم التوصيل" },
    { id: "ORD-03", customer: "عمر حسن", details: "3× شاورما عربي", total: 25.50, status: "قيد التحضير" }
  ];

  const DEFAULT_RESERVATIONS = [
    { id: "RES-01", customer: "محمد علي", guests: "4 أشخاص", date: "2026-12-07 20:00" },
    { id: "RES-02", customer: "ليلى يوسف", guests: "شخصان (2)", date: "2026-12-08 19:30" }
  ];


  // =====================================
  // 2. التعامل مع التخزين المحلي
  // =====================================

  function loadState(key, fallback) {
    try {
      const raw = localStorage.getItem(key);

      if (!raw) {
        const seeded = fallback.map(item => ({ ...item }));
        localStorage.setItem(key, JSON.stringify(seeded));
        return seeded;
      }

      const parsed = JSON.parse(raw);

      return Array.isArray(parsed)
        ? parsed
        : fallback.map(item => ({ ...item }));

    } catch (error) {
      return fallback.map(item => ({ ...item }));
    }
  }

  function saveState(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error("تعذر حفظ البيانات:", error);
    }
  }

  let meals = loadState(STORAGE_KEYS.meals, DEFAULT_MEALS);
  let orders = loadState(STORAGE_KEYS.orders, DEFAULT_ORDERS);
  let reservations = loadState(STORAGE_KEYS.reservations, DEFAULT_RESERVATIONS);


  // =====================================
  // 3. تحديد عناصر الصفحة
  // =====================================

  const mealsTableBody = document.getElementById("mealsTableBody");
  const ordersTableBody = document.getElementById("ordersTableBody");
  const reservationsTableBody = document.getElementById("reservationsTableBody");

  const mealSearchInput = document.getElementById("mealSearch");
  const addMealForm = document.getElementById("addMealForm");

  const themeToggleBtn = document.getElementById("themeToggleBtn");

  const sidebar = document.getElementById("sidebar");
  const menuToggleBtn = document.getElementById("menuToggleBtn");

  const toastEl = document.getElementById("toast");


  // =====================================
  // 4. رسائل التنبيه
  // =====================================

  let toastTimer = null;

  function showToast(message, isError = false) {
    if (!toastEl) return;

    toastEl.textContent = message;
    toastEl.classList.toggle("error", isError);
    toastEl.classList.add("show");

    if (toastTimer) {
      clearTimeout(toastTimer);
    }

    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2600);
  }


  // =====================================
  // 5. تحديث الإحصائيات
  // =====================================

  function updateKPIs() {
    const revenue = orders.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0
    );

    const revenueElement = document.getElementById("kpiRevenue");
    const ordersElement = document.getElementById("kpiOrders");
    const mealsElement = document.getElementById("kpiMeals");
    const reservationsElement = document.getElementById("kpiReservations");

    if (revenueElement) {
      revenueElement.textContent = "$" + revenue.toFixed(2);
    }

    if (ordersElement) {
      ordersElement.textContent = orders.length;
    }

    if (mealsElement) {
      mealsElement.textContent = meals.length;
    }

    if (reservationsElement) {
      reservationsElement.textContent = reservations.length;
    }
  }


  // =====================================
  // 6. حماية النصوص المعروضة
  // =====================================

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }


  // =====================================
  // 7. تنسيق تفاصيل الطلب
  // =====================================

  function formatOrderDetails(order) {
    if (Array.isArray(order.items) && order.items.length > 0) {
      return order.items
        .map(item => `${item.quantity}× ${item.name}`)
        .join("، ");
    }

    return order.details || "—";
  }


  // =====================================
  // 8. تنسيق عدد الأشخاص
  // =====================================

  function formatGuests(guests) {
    const value = String(guests || "").trim();

    if (value === "2") return "شخصان (2)";
    if (value === "4") return "4 أشخاص";
    if (value === "6") return "6 أشخاص";
    if (value === "8") return "+8 أشخاص";

    return value || "—";
  }


  // =====================================
  // 9. تنسيق موعد الحجز
  // =====================================

  function formatReservationDate(date) {
    return String(date || "—").replace("T", " ");
  }


  // =====================================
  // 10. عرض الوجبات
  // =====================================

  function renderMeals() {
    if (!mealsTableBody) return;

    const query = mealSearchInput
      ? mealSearchInput.value.trim().toLowerCase()
      : "";

    const filteredMeals = meals.filter(meal =>
      String(meal.name || "").toLowerCase().includes(query)
    );

    if (filteredMeals.length === 0) {
      mealsTableBody.innerHTML = `
        <tr>
          <td colspan="5" class="empty-row">
            لا توجد وجبات مطابقة للبحث
          </td>
        </tr>
      `;
      return;
    }

    mealsTableBody.innerHTML = filteredMeals.map((meal, index) => `
      <tr>
        <td>${index + 1}</td>

        <td>${escapeHtml(meal.name)}</td>

        <td>${escapeHtml(meal.category)}</td>

        <td class="price-cell">
          $${Number(meal.price || 0).toFixed(2)}
        </td>

        <td>
          <button
            type="button"
            class="btn-action btn-danger"
            data-action="delete-meal"
            data-id="${escapeHtml(meal.id)}">
            حذف
          </button>
        </td>
      </tr>
    `).join("");
  }


  // =====================================
  // 11. عرض الطلبات
  // =====================================

  function renderOrders() {
    if (!ordersTableBody) return;

    if (orders.length === 0) {
      ordersTableBody.innerHTML = `
        <tr>
          <td colspan="6" class="empty-row">
            لا توجد طلبات واردة حالياً
          </td>
        </tr>
      `;
      return;
    }

    ordersTableBody.innerHTML = orders.map(order => {
      const status = order.status || "قيد التحضير";
      const isDone = status === "تم التوصيل";

      const badgeClass = isDone
        ? "badge-done"
        : "badge-pending";

      return `
        <tr>
          <td>
            <span class="order-id">
              #${escapeHtml(order.id)}
            </span>
          </td>

          <td>${escapeHtml(order.customer || "—")}</td>

          <td>${escapeHtml(formatOrderDetails(order))}</td>

          <td class="price-cell">
            $${Number(order.total || 0).toFixed(2)}
          </td>

          <td>
            <span class="badge ${badgeClass}">
              ${escapeHtml(status)}
            </span>
          </td>

          <td>
            <button
              type="button"
              class="btn-action btn-success"
              data-action="toggle-order"
              data-id="${escapeHtml(order.id)}">
              تبديل
            </button>
          </td>
        </tr>
      `;
    }).join("");
  }


  // =====================================
  // 12. عرض الحجوزات
  // =====================================

  function renderReservations() {
    if (!reservationsTableBody) return;

    if (reservations.length === 0) {
      reservationsTableBody.innerHTML = `
        <tr>
          <td colspan="4" class="empty-row">
            لا توجد حجوزات طاولات حالياً
          </td>
        </tr>
      `;
      return;
    }

    reservationsTableBody.innerHTML = reservations.map(reservation => {
      const customer = reservation.customer || reservation.name || "—";
      const guests = formatGuests(reservation.guests);
      const date = formatReservationDate(
        reservation.date || reservation.time
      );

      return `
        <tr>
          <td>${escapeHtml(customer)}</td>

          <td>${escapeHtml(guests)}</td>

          <td class="price-cell">
            ${escapeHtml(date)}
          </td>

          <td>
            <button
              type="button"
              class="btn-action btn-danger"
              data-action="cancel-reservation"
              data-id="${escapeHtml(reservation.id)}">
              إلغاء
            </button>
          </td>
        </tr>
      `;
    }).join("");
  }


  // =====================================
  // 13. عرض جميع البيانات
  // =====================================

  function renderAll() {
    renderMeals();
    renderOrders();
    renderReservations();
    updateKPIs();
  }


  // =====================================
  // 14. إضافة وجبة جديدة
  // =====================================

  if (addMealForm) {
    addMealForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const nameInput = document.getElementById("mealName");
      const categoryInput = document.getElementById("mealCategory");
      const priceInput = document.getElementById("mealPrice");

      if (!nameInput || !categoryInput || !priceInput) return;

      const name = nameInput.value.trim();
      const category = categoryInput.value;
      const price = Number(priceInput.value);

      if (!name) {
        showToast("يرجى إدخال اسم الوجبة", true);
        nameInput.focus();
        return;
      }

      if (!category) {
        showToast("يرجى اختيار تصنيف الوجبة", true);
        categoryInput.focus();
        return;
      }

      if (!Number.isFinite(price) || price <= 0) {
        showToast("يرجى إدخال سعر صحيح أكبر من صفر", true);
        priceInput.focus();
        return;
      }

      const nextId = meals.reduce(
        (max, meal) => Math.max(max, Number(meal.id) || 0),
        0
      ) + 1;

      meals.push({
        id: nextId,
        name,
        category,
        price
      });

      saveState(STORAGE_KEYS.meals, meals);

      addMealForm.reset();

      renderMeals();
      updateKPIs();

      showToast("تمت إضافة الوجبة إلى القائمة بنجاح");
    });
  }


  // =====================================
  // 15. البحث عن الوجبات
  // =====================================

  if (mealSearchInput) {
    mealSearchInput.addEventListener("input", renderMeals);
  }


  // =====================================
  // 16. حذف وجبة
  // =====================================

  if (mealsTableBody) {
    mealsTableBody.addEventListener("click", function (event) {
      const button = event.target.closest("[data-action='delete-meal']");

      if (!button) return;

      const id = String(button.dataset.id);

      meals = meals.filter(meal => String(meal.id) !== id);

      saveState(STORAGE_KEYS.meals, meals);

      renderMeals();
      updateKPIs();

      showToast("تم حذف الوجبة من القائمة");
    });
  }


  // =====================================
  // 17. تحديث حالة الطلب
  // =====================================

  if (ordersTableBody) {
    ordersTableBody.addEventListener("click", function (event) {
      const button = event.target.closest("[data-action='toggle-order']");

      if (!button) return;

      const id = String(button.dataset.id);

      orders = orders.map(order => {
        if (String(order.id) === id) {
          return {
            ...order,
            status: order.status === "قيد التحضير"
              ? "تم التوصيل"
              : "قيد التحضير"
          };
        }

        return order;
      });

      saveState(STORAGE_KEYS.orders, orders);

      renderOrders();
      updateKPIs();

      showToast("تم تحديث حالة الطلب");
    });
  }


  // =====================================
  // 18. إلغاء حجز
  // =====================================

  if (reservationsTableBody) {
    reservationsTableBody.addEventListener("click", function (event) {
      const button = event.target.closest("[data-action='cancel-reservation']");

      if (!button) return;

      const id = String(button.dataset.id);

      reservations = reservations.filter(
        reservation => String(reservation.id) !== id
      );

      saveState(STORAGE_KEYS.reservations, reservations);

      renderReservations();
      updateKPIs();

      showToast("تم إلغاء الحجز بنجاح");
    });
  }


  // =====================================
  // 19. الوضع الليلي والنهاري
  // =====================================

  function applyTheme(isDark) {
    document.body.classList.toggle("dark-mode", isDark);

    if (themeToggleBtn) {
      themeToggleBtn.textContent = isDark
        ? "الوضع النهاري"
        : "الوضع الليلي";
    }
  }

  let isDarkTheme = false;

  try {
    isDarkTheme = localStorage.getItem(STORAGE_KEYS.theme) === "dark";
  } catch (error) {
    isDarkTheme = false;
  }

  applyTheme(isDarkTheme);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", function () {
      isDarkTheme = !isDarkTheme;

      applyTheme(isDarkTheme);

      try {
        localStorage.setItem(
          STORAGE_KEYS.theme,
          isDarkTheme ? "dark" : "light"
        );
      } catch (error) {
        console.error("تعذر حفظ الوضع:", error);
      }
    });
  }


  // =====================================
  // 20. مزامنة البيانات بين الصفحات
  // =====================================

  window.addEventListener("storage", function (event) {
    if (event.key === STORAGE_KEYS.orders) {
      orders = loadState(STORAGE_KEYS.orders, DEFAULT_ORDERS);
      renderOrders();
      updateKPIs();
    }

    else if (event.key === STORAGE_KEYS.reservations) {
      reservations = loadState(
        STORAGE_KEYS.reservations,
        DEFAULT_RESERVATIONS
      );

      renderReservations();
      updateKPIs();
    }

    else if (event.key === STORAGE_KEYS.meals) {
      meals = loadState(STORAGE_KEYS.meals, DEFAULT_MEALS);
      renderMeals();
      updateKPIs();
    }

    else if (event.key === STORAGE_KEYS.theme) {
      isDarkTheme = event.newValue === "dark";
      applyTheme(isDarkTheme);
    }
  });


  // =====================================
  // 21. القائمة الجانبية
  // =====================================

  document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", function () {
      document.querySelectorAll(".nav-link").forEach(item => {
        item.classList.remove("active");
      });

      this.classList.add("active");

      if (sidebar) {
        sidebar.classList.remove("open");
      }
    });
  });

  if (menuToggleBtn && sidebar) {
    menuToggleBtn.addEventListener("click", function () {
      sidebar.classList.toggle("open");
    });
  }


  // =====================================
  // 22. تشغيل الصفحة
  // =====================================

  renderAll();

})();
