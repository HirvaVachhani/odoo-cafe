import React, { createContext, useState, useContext } from 'react';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
    const [cart, setCart] = useState([]);
    const [selectedTable, setSelectedTable] = useState(null);
    const [session, setSession] = useState(null); // Active POS session
    const [customer, setCustomer] = useState(null); // Selected Customer

    const addToCart = (product, variant = null) => {
        setCart((prevCart) => {
            const existingItem = prevCart.find(
                (item) => item.product.id === product.id && item.variant?.id === variant?.id
            );

            if (existingItem) {
                return prevCart.map((item) =>
                    item === existingItem ? { ...item, quantity: item.quantity + 1 } : item
                );
            } else {
                return [...prevCart, { product, variant, quantity: 1 }];
            }
        });
    };

    const removeFromCart = (productId, variantId = null) => {
        setCart((prevCart) => prevCart.filter(item => !(item.product.id === productId && item.variant?.id === variantId)));
    };

    const clearCart = () => {
        setCart([]);
        setCustomer(null); // Also clear customer? Maybe
    };

    const updateQuantity = (productId, variantId, delta) => {
        setCart((prevCart) => {
            return prevCart.map(item => {
                if (item.product.id === productId && item.variant?.id === variantId) {
                    const newQty = item.quantity + delta;
                    if (newQty <= 0) return null;
                    return { ...item, quantity: newQty };
                }
                return item;
            }).filter(Boolean);
        });
    };

    const cartTotal = cart.reduce((total, item) => {
        const price = item.variant ? item.variant.extra_price + item.product.price : item.product.price;
        return total + price * item.quantity;
    }, 0);

    return (
        <CartContext.Provider value={{
            cart, addToCart, removeFromCart, clearCart, updateQuantity, cartTotal,
            selectedTable, setSelectedTable,
            session, setSession,
            customer, setCustomer
        }}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => useContext(CartContext);
