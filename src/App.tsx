import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import Products from "@/pages/Products";
import Cart from "@/pages/Cart";
import Checkout from "@/pages/Checkout";
import Confirmation from "@/pages/Confirmation";
import Orders from "@/pages/Orders";
import OrderDetail from "@/pages/OrderDetail";
import Account from "@/pages/Account";
import Login from "@/pages/Login";
import Help from "@/pages/Help";
import AdminLayout from "@/admin/AdminLayout";
import AdminLogin from "@/admin/AdminLogin";
import Dashboard from "@/admin/Dashboard";
import Prices from "@/admin/Prices";
import AdminProducts from "@/admin/Products";
import Procurement from "@/admin/Procurement";
import Packing from "@/admin/Packing";
import AdminOrders from "@/admin/Orders";
import Complaints from "@/admin/Complaints";
import SettingsPage from "@/admin/SettingsPage";
import Areas from "@/admin/Areas";
import Leads from "@/admin/Leads";
import Reports from "@/admin/Reports";
import Staff from "@/admin/Staff";
import Stock from "@/admin/Stock";
import Rider from "@/admin/Rider";
import Social from "@/admin/Social";
import Pages from "@/admin/Pages";
import Media from "@/admin/Media";
import ContentPage from "@/pages/ContentPage";
import Coupons from "@/admin/Coupons";
import Categories from "@/admin/Categories";

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="products" element={<Products />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="confirmation/:id" element={<Confirmation />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:id" element={<OrderDetail />} />
          <Route path="account" element={<Account />} />
          <Route path="login" element={<Login />} />
          <Route path="help" element={<Help />} />
          <Route path="p/:slug" element={<ContentPage />} />
        </Route>
        <Route path="admin/login" element={<AdminLogin />} />
        <Route element={<AdminLayout />}>
          <Route path="admin" element={<Dashboard />} />
          <Route path="admin/prices" element={<Prices />} />
          <Route path="admin/products" element={<AdminProducts />} />
          <Route path="admin/procurement" element={<Procurement />} />
          <Route path="admin/packing" element={<Packing />} />
          <Route path="admin/orders" element={<AdminOrders />} />
          <Route path="admin/complaints" element={<Complaints />} />
          <Route path="admin/settings" element={<SettingsPage />} />
          <Route path="admin/areas" element={<Areas />} />
          <Route path="admin/leads" element={<Leads />} />
          <Route path="admin/reports" element={<Reports />} />
          <Route path="admin/staff" element={<Staff />} />
          <Route path="admin/stock" element={<Stock />} />
          <Route path="admin/social" element={<Social />} />
          <Route path="admin/pages" element={<Pages />} />
          <Route path="admin/media" element={<Media />} />
          <Route path="admin/coupons" element={<Coupons />} />
          <Route path="admin/categories" element={<Categories />} />
          <Route path="rider" element={<Rider />} />
        </Route>
      </Routes>
    </BrowserRouter>
    </MotionConfig>
  );
}
