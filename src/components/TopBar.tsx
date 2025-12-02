import React, { useState, useEffect } from 'react'
import { getCurrent } from '@tauri-apps/api/window'
import type { SVGProps } from 'react'

import { isMacOS, getCurrentFolderName } from './utils/file-tree-util'

export function MdiWindowMinimize(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      {...props}
    >
      <path fill="currentColor" d="M20 14H4v-4h16"></path>
    </svg>
  )
}

export function MdiWindowMaximize(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      {...props}
    >
      <path fill="currentColor" d="M4 4h16v16H4zm2 4v10h12V8z"></path>
    </svg>
  )
}

export function MdiWindowRestore(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      {...props}
    >
      <path fill="currentColor" d="M4 8h4V4h12v12h-4v4H4zm12 0v6h2V6h-8v2h6zM6 12v6h6v-6z"></path>
    </svg>
  )
}

export function MdiClose(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      viewBox="0 0 22 22"
      {...props}
    >
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.5}
        d="m7 7l10 10M7 17L17 7"
      ></path>
    </svg>
  )
}

// 优化的文件名显示函数
const getDisplayFileName = (filePath: string) => {
  if (!filePath) return '未打开文件'
  
  const fileName = getCurrentFolderName(filePath)
  
  // 如果是空文件名，返回默认值
  if (!fileName) return '未打开文件'
  
  // 去除文件扩展名
  let displayName = fileName
  const lastDotIndex = fileName.lastIndexOf('.')
  if (lastDotIndex > 0) {
    displayName = fileName.substring(0, lastDotIndex)
  }
  
  // 处理特殊文件名
  if (displayName === 'Untitled' || displayName.startsWith('Untitled_')) {
    return '未命名文档'
  }
  
  // 如果文件名是纯数字，添加前缀
  if (/^\d+$/.test(displayName)) {
    return `文档-${displayName}`
  }
  
  // 如果文件名过长，进行截断
  if (displayName.length > 30) {
    return `${displayName.substring(0, 27)}...`
  }
  
  return displayName || '未打开文件'
}

export default function TitleBar({ filePath = '' }) {
  // Hooks必须在条件语句之前调用
  const [isMaximized, setIsMaximized] = useState(false)

  useEffect(() => {
    // 如果是macOS，不需要初始化窗口状态
    if (isMacOS) return

    // 监听窗口状态变化
    const checkWindowState = async () => {
      try {
        const currentWindow = getCurrent()
        const maximized = await currentWindow.isMaximized()
        setIsMaximized(maximized)
      } catch (error) {
        console.error('检查窗口状态失败:', error)
      }
    }

    checkWindowState()

    // 监听窗口状态变化
    const unlistenResize = getCurrent().onResized(() => {
      checkWindowState()
    })

    // 监听窗口移动事件
    const unlistenMove = getCurrent().onMoved(() => {
      checkWindowState()
    })

    return () => {
      unlistenResize.then(fn => fn?.())
      unlistenMove.then(fn => fn?.())
    }
  }, [isMacOS]) // 添加isMacOS作为依赖

  const handleMaximizeToggle = async () => {
    if (isMacOS) return
    
    try {
      const currentWindow = getCurrent()
      // 先获取当前状态，确保状态准确
      const currentMaximized = await currentWindow.isMaximized()
      
      if (currentMaximized) {
        await currentWindow.unmaximize()
        setIsMaximized(false)
      } else {
        await currentWindow.maximize()
        setIsMaximized(true)
      }
    } catch (error) {
      console.error('切换窗口最大化状态失败:', error)
      // 出错时重新检查状态
      try {
        const currentWindow = getCurrent()
        const maximized = await currentWindow.isMaximized()
        setIsMaximized(maximized)
      } catch (err) {
        console.error('重新检查窗口状态失败:', err)
      }
    }
  }

  // 如果是macOS，返回null
  if (isMacOS) {
    return null
  }

  return (
    <div
      data-tauri-drag-region
      className="h-[30px] flex justify-end select-none"
    >
      <div className="flex">
        <div
          onClick={() => getCurrent().minimize()}
          className="w-[30px] h-[30px] inline-flex justify-center items-center cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        >
          <MdiWindowMinimize />
        </div>
        <div
          onClick={handleMaximizeToggle}
          className="w-[30px] h-[30px] inline-flex justify-center items-center cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        >
          {isMaximized ? <MdiWindowRestore /> : <MdiWindowMaximize />}
        </div>
        <div
          onClick={() => getCurrent().close()}
          className="w-[30px] h-[30px] inline-flex justify-center items-center cursor-pointer hover:bg-red-500 hover:text-white transition-colors"
        >
          <MdiClose />
        </div>
      </div>
    </div>
  )
}