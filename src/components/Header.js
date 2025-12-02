import { Logo } from './Logo'
import clsx from 'clsx'
import { toggleTheme } from '../utils/theme'
import React, { useState, useRef, useEffect } from 'react'
import { Sun, MoonStar, LogIn, FileText, Edit3, Check, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import TopBar from './TopBar'
import { isMacOS, getCurrentFolderName } from './utils/file-tree-util'
import LoginDialog from './LoginDialog'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/use-toast'
import { rename } from '@tauri-apps/plugin-fs'

// 优化的文件名显示函数
const getDisplayFileName = (filePath) => {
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

// 可编辑的文件名组件
function EditableFileName({ filePath, onRename }) {
  const { toast } = useToast()
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  const handleEditClick = () => {
    if (!filePath) return

    const fileName = getCurrentFolderName(filePath)
    const lastDotIndex = fileName.lastIndexOf('.')
    const nameWithoutExt = lastDotIndex > 0 ? fileName.substring(0, lastDotIndex) : fileName

    setEditValue(nameWithoutExt)
    setIsEditing(true)
  }

  const handleSave = async () => {
    if (!filePath) {
      setIsEditing(false)
      return
    }

    // 如果输入为空，使用默认文件名
    let finalName = editValue.trim()
    if (!finalName) {
      finalName = '未命名文档'
    }

    try {
      const fileName = getCurrentFolderName(filePath)
      const lastDotIndex = fileName.lastIndexOf('.')
      const fileExt = lastDotIndex > 0 ? fileName.substring(lastDotIndex) : '.md'

      // 简化文件名清理，只移除最危险的字符
      const cleanName = finalName.replace(/[<>:"/\\|?*]/g, '').trim()

      // 如果清理后为空，使用默认文件名
      const safeName = cleanName || '未命名文档'

      // 确保文件名不为空且有效
      if (!safeName || safeName.length === 0) {
        toast({
          title: '文件名无效',
          description: '请输入有效的文件名',
          variant: 'destructive',
        })
        return
      }

      // 修复路径构建：使用更可靠的方法
      // 检查文件路径格式，正确处理Windows路径和Unix路径
      let dirPath = ''
      if (filePath.includes('/')) {
        // Unix风格路径
        const lastSlashIndex = filePath.lastIndexOf('/')
        dirPath = filePath.substring(0, lastSlashIndex + 1)
      } else if (filePath.includes('\\')) {
        // Windows风格路径
        const lastBackslashIndex = filePath.lastIndexOf('\\')
        dirPath = filePath.substring(0, lastBackslashIndex + 1)
      } else {
        // 如果没有路径分隔符，说明文件在当前目录
        dirPath = './'
      }

      const newFileName = safeName + fileExt
      const newFilePath = dirPath + newFileName

      console.log('重命名信息:', {
        filePath,
        dirPath,
        newFileName,
        newFilePath
      })

      // 检查路径是否有效
      if (!newFilePath || newFilePath.trim() === '') {
        toast({
          title: '路径错误',
          description: '生成的文件路径无效',
          variant: 'destructive',
        })
        return
      }

      // 检查是否与当前文件名相同
      if (newFilePath === filePath) {
        toast({
          title: '文件名未改变',
          description: '新文件名与当前文件名相同',
        })
        setIsEditing(false)
        return
      }

      // 直接尝试重命名
      try {
        console.log('开始重命名:', filePath, '->', newFilePath)
        await rename(filePath, newFilePath)
        console.log('重命名成功')

        // 调用重命名回调
        if (onRename) {
          onRename(newFilePath)
        }

        toast({
          title: '重命名成功',
          description: `文件已重命名为 ${newFileName}`,
        })
      } catch (renameError) {
        console.error('重命名失败:', renameError)

        // 详细记录错误信息
        console.error('错误详情:', {
          message: renameError?.message,
          stack: renameError?.stack,
          toString: String(renameError)
        })

        // 根据错误类型提供具体提示
        let errorMessage = '重命名失败，请检查文件名和权限'
        const errorString = String(renameError?.message || renameError || '')

        if (errorString.includes('exists') || errorString.includes('already exists')) {
          errorMessage = '文件已存在，请使用不同的文件名'
        } else if (errorString.includes('permission') || errorString.includes('access denied')) {
          errorMessage = '没有写入权限，文件可能被其他程序占用'
        } else if (errorString.includes('not found') || errorString.includes('no such file')) {
          errorMessage = '原文件不存在或已被删除'
        } else if (errorString.includes('invalid') || errorString.includes('illegal')) {
          errorMessage = '文件名包含非法字符'
        } else if (errorString.includes('path') || errorString.includes('directory')) {
          errorMessage = '路径错误，请检查文件路径格式'
        }

        toast({
          title: '重命名失败',
          description: errorMessage,
          variant: 'destructive',
        })
      }
    } catch (error) {
      console.error('重命名过程中发生错误:', error)
      toast({
        title: '重命名失败',
        description: '重命名过程中发生未知错误',
        variant: 'destructive',
      })
    } finally {
      setIsEditing(false)
    }
  }

  const handleCancel = () => {
    setIsEditing(false)
    setEditValue('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSave()
    } else if (e.key === 'Escape') {
      handleCancel()
    }
  }

  if (!filePath) {
    return (
      <div className="flex items-center space-x-2 max-w-full">
        <FileText className="w-4 h-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          未打开文件
        </span>
      </div>
    )
  }

  if (isEditing) {
    return (
      <div className="flex items-center space-x-2 max-w-full">
        <FileText className="w-4 h-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
        <Input
          ref={inputRef}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          className="h-6 text-sm max-w-[200px]"
          placeholder="输入新文件名"
        />
        <Button
          size="icon"
          variant="ghost"
          onClick={handleSave}
          className="h-6 w-6"
          title="保存"
        >
          <Check className="w-3 h-3" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={handleCancel}
          className="h-6 w-6"
          title="取消"
        >
          <X className="w-3 h-3" />
        </Button>
      </div>
    )
  }

  return (
    <div className="flex items-center space-x-2 max-w-full group">
      <FileText className="w-4 h-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
      <span
        className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate max-w-[300px] cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        title={`点击重命名: ${filePath}`}
        onClick={handleEditClick}
      >
        {getDisplayFileName(filePath)}
      </span>
      <Button
        size="icon"
        variant="ghost"
        onClick={handleEditClick}
        className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
        title="重命名文件"
      >
        <Edit3 className="w-3 h-3" />
      </Button>
    </div>
  )
}

export default function Header({ children, logo, filePath = '', onFileRename }) {
  const [loginOpen, setLoginOpen] = useState(false)

  const handleFileRename = (newFilePath) => {
    if (onFileRename) {
      onFileRename(newFilePath)
    }
  }

  return (
    <div>
      <TopBar filePath={filePath} />
      <div
        data-tauri-drag-region
        className={clsx(
          'relative top-0 z-20 flex-none pb-3 px-5 flex items-center justify-between antialiased select-none border-b dark:shadow-lg',
          isMacOS && 'pt-6'
        )}
        style={{ fontFeatureSettings: '"cv02", "cv03", "cv04", "cv11"' }}
      >
        <div className="flex items-center min-w-0 space-x-2">
          {logo || (
            <div className="flex items-center space-x-2">
              <Logo className="flex-none text-black dark:text-white" />
              <span className="text-xl font-medium text-black dark:text-white hidden sm:block">
                CleanMark
              </span>
            </div>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {children}
          <Button
            size="icon"
            onClick={() => setLoginOpen(true)}
            variant="outline"
            title="用户登录"
          >
            <LogIn className="w-5 h-5 stroke-primary" />
          </Button>
          <div className="block mx-2 w-px h-6 bg-gray-200 dark:bg-gray-700" />
          <Button size="icon" onClick={toggleTheme} variant="outline">
            <Sun className="w-5 h-5 stroke-primary fill-sky-100 dark:fill-sky-400/50 hidden dark:block" />
            <MoonStar className="w-5 h-5 stroke-primary fill-sky-100 dark:fill-sky-400/50 dark:hidden" />
          </Button>
        </div>
      </div>

      {/* 文件名显示区域 - 位于功能按钮下方 */}
      <div className="flex items-center justify-center py-2 px-5 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
        <EditableFileName filePath={filePath} onRename={handleFileRename} />
      </div>

      <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
    </div>
  )
}