// index.js
Page({
  data: {
    banners: [
      { id: 1, image: '/static/images/placeholder.svg', link: '' },
      { id: 2, image: '/static/images/placeholder.svg', link: '' },
      { id: 3, image: '/static/images/placeholder.svg', link: '' }
    ],
    navIcons: [
      { id: 1, name: '新品首发', icon: '🆕' },
      { id: 2, name: '限时特惠', icon: '⏰' },
      { id: 3, name: '热卖榜单', icon: '🔥' },
      { id: 4, name: '品牌精选', icon: '👑' },
      { id: 5, name: '分类', icon: '📋' }
    ],
    hotProducts: [
      { id: 1, name: '商品名称1', price: 199, originalPrice: 299, image: '/static/images/placeholder.svg', sales: 1000 },
      { id: 2, name: '商品名称2', price: 99, originalPrice: 199, image: '/static/images/placeholder.svg', sales: 500 },
      { id: 3, name: '商品名称3', price: 299, originalPrice: 399, image: '/static/images/placeholder.svg', sales: 200 },
      { id: 4, name: '商品名称4', price: 159, originalPrice: 259, image: '/static/images/placeholder.svg', sales: 300 }
    ],
    recommendProducts: [
      { id: 1, name: '推荐商品1', price: 129, image: '/static/images/placeholder.svg' },
      { id: 2, name: '推荐商品2', price: 89, image: '/static/images/placeholder.svg' },
      { id: 3, name: '推荐商品3', price: 199, image: '/static/images/placeholder.svg' },
      { id: 4, name: '推荐商品4', price: 149, image: '/static/images/placeholder.svg' },
      { id: 5, name: '推荐商品5', price: 239, image: '/static/images/placeholder.svg' },
      { id: 6, name: '推荐商品6', price: 79, image: '/static/images/placeholder.svg' }
    ]
  },
  
  onLoad() {
    // 可以在这里获取数据
  },
  
  navigateToDetail(e) {
    const productId = e.currentTarget.dataset.id;
    // 在实际应用中，这里可能需要跳转到商品详情页
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },
  
  navigateToCategory(e) {
    const categoryId = e.currentTarget.dataset.id;
    // 在实际应用中，这里可能需要跳转到对应分类页
    wx.switchTab({
      url: '/pages/category/category'
    });
  }
})
