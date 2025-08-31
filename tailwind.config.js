// tailwind.config.js
export default {
    content: [
        './resources/**/*.jsx',
        './resources/**/*.tsx',
        './resources/**/*.ts',
    ],
    theme: {
        extend: {
            colors: {
                'dark-blue': '#20202A',
                'light-blue': '#3E82FF',
                'gray-blue': '#4D4D5F',
            },
            fontFamily: {
                'default': "Inter",
                'hand': "Playfair",
            }
        },
    },
    plugins: [],
};
