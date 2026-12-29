const isTest = process.env.NODE_ENV === 'test';

module.exports = {
  presets: [
    ['@babel/preset-env', isTest ? { targets: { node: 'current' } } : { targets: 'defaults' }],
    ['@babel/preset-react', { runtime: 'automatic', development: process.env.NODE_ENV !== 'production',}],
  ],
};
