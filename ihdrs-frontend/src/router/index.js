// router.index.js

import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'
import NProgress from 'nprogress'

// 路由配置
export const routes = [
    {
        path: '/login',
        name: 'Login',
        component: () => import('@/views/auth/Login.vue'),
        meta: {
            title: '登录',
            requireAuth: false,
            hideInMenu: true
        }
    },
    {
        path: '/register',
        name: 'Register',
        component: () => import('@/views/auth/Register.vue'),
        meta: {
            title: '注册',
            requireAuth: false,
            hideInMenu: true
        }
    },
    {
        path: '/',
        component: () => import('@/layout/index.vue'),
        redirect: '/dashboard',
        children: [
            {
                path: 'dashboard',
                name: 'Dashboard',
                component: () => import('@/views/dashboard/index.vue'),
                meta: {
                    title: '仪表板',
                    icon: 'DataBoard',
                    requireAuth: true
                }
            }/*,{
                path: 'profile',
                name: 'Profile',
                component: () => import('@/views/profile/index.vue'),
                meta: {
                    title: '个人资料',
                    requireAuth: true,
                    hideInMenu: true
                }
            }*/
        ]
    },
    // 个人中心
    {
        path: '/account',
        component: () => import('@/layout/index.vue'),
        redirect: '/account/profile',
        meta: {
            title: '个人中心',
            icon: 'User',
            requireAuth: true,
            hideInMenu: true },
        children: [
            {
                path: 'profile',
                name: 'AccountProfile',
                component: () => import('@/views/profile/index.vue'),
                meta: { title: '个人资料', requireAuth: true, hideInMenu: true }
            }
            // 以后可继续加：
            // { path: 'security', name: 'AccountSecurity', component: () => import('@/views/profile/security.vue'), meta: { title: '安全设置', requireAuth: true, hideInMenu: true } },
            // { path: 'preference', name: 'AccountPreference', component: () => import('@/views/profile/preference.vue'), meta: { title: '偏好设置', requireAuth: true, hideInMenu: true } },
        ]
    },

    { path: '/profile', redirect: '/account/profile' },
    {
        path: '/recognition',
        component: () => import('@/layout/index.vue'),
        redirect: '/recognition/write',
        meta: {
            title: '识别管理',
            icon: 'View',
        },
        children: [
            {
                path: '/recognition/write',
                name: 'RecognitionWrite',
                component: () => import('@/views/recognition/HandwritingRecognition.vue'),
                meta: {
                    title: '手写识别功能',
                    icon: 'EditPen'
                }
            },
            {
                path: '/recognition/history',
                name: 'RecognitionHistory',
                component: () => import('@/views/recognition/HistoryManagement.vue'),
                meta: {
                    title: '识别历史管理',
                    icon: 'Document',
                    roles: ['USER', 'ADMIN']
                }
            },
            {
                path: '/recognition/feedback',
                name: 'RecognitionFeedback',
                component: () => import('@/views/recognition/FeedbackManagement.vue'),
                meta: {
                    title: '用户反馈管理',
                    icon: 'ChatLineRound',
                    roles: ['ADMIN']
                }
            }
        ]
    },
    {
        path: '/models',
        component: () => import('@/layout/index.vue'),
        redirect: '/models/list',
        meta: {
            title: '模型管理',
            icon: 'Setting',
            requireAuth: true,
            roles: ['ADMIN']
        },
        children: [
            {
                path: 'list',
                name: 'ModelList',
                component: () => import('@/views/models/ModelManagement.vue'),
                meta: {
                    title: '模型列表',
                    icon: 'List',
                    requireAuth: true,
                    roles: ['ADMIN']
                }
            }/*,
            {
                path: 'training',
                name: 'ModelTraining',
                component: () => import('@/views/models/training.vue'),
                meta: {
                    title: '模型训练',
                    icon: 'Operation',
                    requireAuth: true,
                    roles: ['ADMIN']
                }
            }*/
        ]
    },
    {
        path: '/users',
        component: () => import('@/layout/index.vue'),
        redirect: '/users/list',
        meta: {
            title: '用户管理',
            icon: 'User',
            requireAuth: true,
            roles: ['ADMIN']
        },
        children: [
            {
                path: 'list',
                name: 'UserList',
                component: () => import('@/views/users/UserManagement.vue'),
                meta: {
                    title: '用户列表',
                    icon: 'List',
                    requireAuth: true,
                    roles: ['ADMIN']
                }
            }
        ]
    },
    {
        path: '/statistics',
        component: () => import('@/layout/index.vue'),
        redirect: '/statistics/overview',
        meta: {
            title: '统计分析',
            icon: 'DataAnalysis',
            requireAuth: true,
            roles: ['ADMIN']
        }/*,
        children: [
            {
                path: 'overview',
                name: 'StatisticsOverview',
                component: () => import('@/views/statistics/overview.vue'),
                meta: {
                    title: '系统概览',
                    icon: 'DataBoard',
                    requireAuth: true,
                    roles: ['ADMIN']
                }
            }
        ]*/
    }/*,
    {
        path: '/:pathMatch(.*)*',
        name: 'NotFound',
        component: () => import('@/views/error/404.vue'),
        meta: {
            title: '页面未找到',
            hideInMenu: true
        }
    }*/
]

const router = createRouter({
    history: createWebHistory(),
    routes,
    scrollBehavior(to, from, savedPosition) {
        if (savedPosition) {
            return savedPosition
        } else {
            return { top: 0 }
        }
    }
})

router.beforeEach(async (to, from, next) => {
    NProgress.start()

    const userStore = useUserStore()

    document.title = `${to.meta.title || '页面'} - IHDRS管理系统`

    if (!to.meta.requireAuth) {
        if (userStore.isLoggedIn && (to.path === '/login' || to.path === '/register')) {
            next('/')
            return
        }
        next()
        return
    }

    if (!userStore.isLoggedIn) {
        ElMessage.warning('请先登录')
        next({
            path: '/login',
            query: { redirect: to.fullPath }
        })
        return
    }

    const isTokenValid = await userStore.validateToken()
    if (!isTokenValid) {
        next({
            path: '/login',
            query: { redirect: to.fullPath }
        })
        return
    }

    // 检查角色权限
    if (to.meta.roles && to.meta.roles.length > 0) {
        const hasPermission = to.meta.roles.some(role => userStore.hasRole(role))
        if (!hasPermission) {
            ElMessage.error('权限不足')
            next('/dashboard')
            return
        }
    }

    next()
})

router.afterEach(() => {
    NProgress.done()
})

export default router